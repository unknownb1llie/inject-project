import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { orders } from "@/server/db/schema";
import { accessCondition, type OrderAccess } from "./access";
import type { OrderDeps } from "./deps";
import { handleAscentEvent, type EventOutcome } from "./webhook";

/**
 * Development only: confirms a PIX as if Ascent had sent charge.paid, through the same
 * event path as the real webhook. Returns null when the order is not the user's or not payable.
 */
export async function simulatePayment(deps: OrderDeps, access: OrderAccess, orderId: string): Promise<EventOutcome | null> {
  if (deps.liveMode) throw new Error("simulatePayment is disabled in live mode");
  const allowed = accessCondition(access);
  if (!allowed || !z.uuid().safeParse(orderId).success) return null;

  const [order] = await deps.db
    .select({ chargeId: orders.ascentChargeId })
    .from(orders)
    .where(and(eq(orders.id, orderId), allowed, eq(orders.status, "pending_payment")));
  if (!order?.chargeId) return null;

  await deps.ascent.simulate(order.chargeId, "paid");
  return handleAscentEvent(deps, { id: `sim_${order.chargeId}`, type: "charge.paid", livemode: false, chargeId: order.chargeId, externalId: orderId, amountCents: null });
}
