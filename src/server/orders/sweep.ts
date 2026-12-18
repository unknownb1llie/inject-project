import { and, eq, isNotNull, lt } from "drizzle-orm";
import { orders } from "@/server/db/schema";
import type { OrderDeps } from "./deps";
import { fulfillOrder, refundOrder } from "./fulfill";
import { reportUnsentPurchases } from "./report-purchase";
import { transition } from "./status";
import { markPaid } from "./webhook";

const MINUTE = 60_000;

export type SweepReport = { reconciled: number; resumed: number; refundsRetried: number; parked: number; purchasesReported: number };

/**
 * Safety net run by the cron: recovers from missed webhooks and from background work that died.
 * Every step is guarded by a status transition, so running it concurrently is harmless.
 */
export async function sweepStuckOrders(deps: OrderDeps): Promise<SweepReport> {
  const { db } = deps;
  const now = deps.now();
  const ago = (minutes: number) => new Date(now.getTime() - minutes * MINUTE);
  const report: SweepReport = { reconciled: 0, resumed: 0, refundsRetried: 0, parked: 0, purchasesReported: 0 };

  // 1. PIX past validity: ask Ascent what really happened.
  const overdue = await db
    .select({ id: orders.id, chargeId: orders.ascentChargeId })
    .from(orders)
    .where(and(eq(orders.status, "pending_payment"), isNotNull(orders.ascentChargeId), lt(orders.expiresAt, ago(2))));
  for (const order of overdue) {
    if (!order.chargeId) continue;
    try {
      const charge = await deps.ascent.getCharge(order.chargeId);
      if (charge.status === "paid") {
        const outcome = await db.transaction((tx) => markPaid(tx, order.id, now));
        if (outcome.action === "fulfill") await fulfillOrder(deps, order.id);
        if (outcome.action === "refund") await refundOrder(deps, order.id);
      } else if (charge.status !== "pending" || charge.expiresAt === null || charge.expiresAt < ago(2)) {
        await transition(db, order.id, ["pending_payment"], charge.status === "canceled" ? "canceled" : "expired", now);
      }
      report.reconciled++;
    } catch (error) {
      console.error("[sweep] charge reconciliation failed", { orderId: order.id, error });
    }
  }

  // 2. Paid but the post-webhook purchase never started (gift cards wait for manual delivery).
  const paid = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "paid"), eq(orders.kind, "account"), lt(orders.updatedAt, ago(2))));
  for (const order of paid) {
    await fulfillOrder(deps, order.id);
    report.resumed++;
  }

  // 3. Refunds that did not go through yet.
  const refunding = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "refunding"), lt(orders.updatedAt, ago(5))));
  for (const order of refunding) {
    await refundOrder(deps, order.id);
    report.refundsRetried++;
  }

  // 4. A purchase that started and never finished: we cannot know if LZT charged us.
  const stuck = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "purchasing"), lt(orders.updatedAt, ago(15))));
  for (const order of stuck) {
    if (await transition(db, order.id, ["purchasing"], "needs_attention", now, { failureReason: "purchase_interrupted" })) {
      console.error("[sweep] purchase interrupted — needs attention", { orderId: order.id });
      report.parked++;
    }
  }

  // 5. Sales Meta has not received yet.
  report.purchasesReported = await reportUnsentPurchases(deps);

  return report;
}
