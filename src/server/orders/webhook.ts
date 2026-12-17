import { eq } from "drizzle-orm";
import type { AscentEvent } from "@/server/ascent/client";
import type { Db } from "@/server/db/client";
import { orders, webhookEvents } from "@/server/db/schema";
import { isUniqueViolation, type OrderDeps } from "./deps";
import { transition } from "./status";

export type EventOutcome =
  | { action: "fulfill"; orderId: string }
  | { action: "refund"; orderId: string }
  | { action: "duplicate" }
  | { action: "ignored" }
  | { action: "none" };

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * Marks an order paid. A payment that arrives after expiry is still honoured; if another
 * order took the listing meanwhile, the money goes back instead.
 */
export async function markPaid(tx: Tx, orderId: string, now: Date): Promise<EventOutcome> {
  try {
    const paid = await tx.transaction((sp) => transition(sp, orderId, ["pending_payment", "expired", "canceled"], "paid", now, { paidAt: now }));
    return paid ? { action: "fulfill", orderId } : { action: "none" };
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const moved = await transition(tx, orderId, ["expired", "canceled"], "refunding", now, { paidAt: now, failureReason: "paid_after_listing_taken" });
    return moved ? { action: "refund", orderId } : { action: "none" };
  }
}

/** Applies one Ascent webhook event exactly once. Slow work (LZT purchase, refund) is returned, not done here. */
export async function handleAscentEvent(deps: OrderDeps, event: AscentEvent): Promise<EventOutcome> {
  if (event.livemode !== deps.liveMode) return { action: "ignored" };
  const now = deps.now();

  return deps.db.transaction(async (tx) => {
    const inserted = await tx.insert(webhookEvents).values({ eventId: event.id, type: event.type }).onConflictDoNothing().returning({ id: webhookEvents.eventId });
    if (inserted.length === 0) return { action: "duplicate" };

    const [order] = await tx.select({ id: orders.id }).from(orders).where(eq(orders.ascentChargeId, event.chargeId));
    if (!order) {
      console.warn("[webhook] event for unknown charge", { eventId: event.id, type: event.type, chargeId: event.chargeId });
      return { action: "none" };
    }

    switch (event.type) {
      case "charge.paid":
        return markPaid(tx, order.id, now);
      case "charge.expired":
        await transition(tx, order.id, ["pending_payment"], "expired", now);
        return { action: "none" };
      case "charge.canceled":
        await transition(tx, order.id, ["pending_payment"], "canceled", now);
        return { action: "none" };
      case "refund.completed":
        await transition(tx, order.id, ["refunding"], "refunded", now);
        return { action: "none" };
      case "refund.failed":
        await transition(tx, order.id, ["refunding", "refunded"], "needs_attention", now, { failureReason: "refund_failed" });
        console.error("[webhook] refund failed — manual action needed", { orderId: order.id });
        return { action: "none" };
      default:
        return { action: "none" };
    }
  });
}
