import { eq } from "drizzle-orm";
import { AscentError } from "@/server/ascent/client";
import { encrypt } from "@/server/crypto";
import { listings, orderCredentials, orders } from "@/server/db/schema";
import { mapItem } from "@/server/lzt/mappers";
import { coversCost } from "@/server/pricing";
import type { OrderDeps } from "./deps";
import { transition } from "./status";

export type DeliveredCredentials = { login: string; password: string; email?: { login: string; password: string } };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Buys the account on LZT for a paid order. Only the caller that claims the order buys. */
export async function fulfillOrder(deps: OrderDeps, orderId: string): Promise<void> {
  const { db } = deps;
  // Gift cards are delivered by hand: they stay paid until someone sends the code.
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (order?.kind !== "account" || order.listingId === null) return;
  const listingId = order.listingId;
  if (!(await transition(db, orderId, ["paid"], "purchasing", deps.now()))) return;
  let costCents = order.costCents;
  let repriced = false;

  for (let attempt = 1; attempt <= deps.maxBuyAttempts; attempt++) {
    const result = await deps.lzt.fastBuy(listingId, costCents / 100);

    if (result.kind === "ok") {
      const creds: DeliveredCredentials = { login: result.login, password: result.password, ...(result.email ? { email: result.email } : {}) };
      const sealed = encrypt(JSON.stringify(creds), deps.credentialsKey);
      await db.transaction(async (tx) => {
        await tx.insert(orderCredentials).values({ orderId, ...sealed });
        await transition(tx, orderId, ["purchasing"], "delivered", deps.now(), { deliveredAt: deps.now() });
        await tx.update(listings).set({ available: false }).where(eq(listings.itemId, listingId));
      });
      return;
    }

    if (result.kind === "retry") {
      if (attempt < deps.maxBuyAttempts) await sleep(deps.retryDelayMs * attempt);
      continue;
    }

    if (result.kind === "error") {
      // LZT may or may not have charged us: a human must check before money moves.
      console.error("[fulfill] LZT purchase error — needs attention", { orderId, listingId, message: result.message });
      await transition(db, orderId, ["purchasing"], "needs_attention", deps.now(), { failureReason: `lzt_error: ${result.message}`.slice(0, 500) });
      return;
    }

    // The BRL cost follows the exchange rate while the PIX is open: buy at the new cost once if the margin holds.
    if (result.kind === "price_changed" && !repriced) {
      repriced = true;
      const newCost = await currentCost(deps, order, listingId);
      if (newCost !== null && coversCost(order.priceCents, newCost, deps.pricing.margins[order.game])) {
        costCents = newCost;
        await db.update(orders).set({ costCents, updatedAt: deps.now() }).where(eq(orders.id, orderId));
        continue;
      }
    }

    // sold, price_changed, no_balance: nothing was bought, give the money back.
    if (result.kind === "no_balance") console.error("[fulfill] LZT balance too low — top up", { orderId, listingId });
    await db.update(listings).set({ available: false }).where(eq(listings.itemId, listingId));
    await transition(db, orderId, ["purchasing"], "refunding", deps.now(), { failureReason: `${result.kind}: ${result.message}`.slice(0, 500) });
    await refundOrder(deps, orderId);
    return;
  }

  console.error("[fulfill] LZT kept asking to retry — needs attention", { orderId, listingId });
  await transition(db, orderId, ["purchasing"], "needs_attention", deps.now(), { failureReason: "lzt_retry_exhausted" });
}

/** The live LZT cost of the order's account, or null when it can no longer be bought. */
async function currentCost(deps: OrderDeps, order: typeof orders.$inferSelect, listingId: number): Promise<number | null> {
  try {
    const item = await deps.lzt.getItem(listingId);
    const fresh = item ? mapItem(order.game, item, { margin: deps.pricing.margins[order.game], maxPriceCents: deps.pricing.maxPriceCents }) : null;
    return fresh?.costCents ?? null;
  } catch (error) {
    console.error("[fulfill] LZT price recheck failed", { orderId: order.id, error });
    return null;
  }
}

/** Refunds the full charge of an order in `refunding`. Safe to call repeatedly (idempotency key). */
export async function refundOrder(deps: OrderDeps, orderId: string): Promise<void> {
  const [order] = await deps.db.select().from(orders).where(eq(orders.id, orderId));
  if (order?.status !== "refunding" || !order.ascentChargeId) return;
  try {
    const refund = await deps.ascent.refund({ chargeId: order.ascentChargeId, orderId, reason: "Conta indisponível na Inject" });
    if (refund.status === "completed") await transition(deps.db, orderId, ["refunding"], "refunded", deps.now());
    if (refund.status === "failed") await transition(deps.db, orderId, ["refunding"], "needs_attention", deps.now(), { failureReason: "refund_failed" });
  } catch (error) {
    console.error("[refund] Ascent refund failed", { orderId, error });
    // Client errors will not fix themselves (e.g. key without refund permission): park for review.
    if (error instanceof AscentError && error.status < 500) {
      await transition(deps.db, orderId, ["refunding"], "needs_attention", deps.now(), { failureReason: `refund_error: ${error.code}` });
    }
  }
}
