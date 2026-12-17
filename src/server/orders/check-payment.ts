import { and, eq } from "drizzle-orm";
import { orders } from "@/server/db/schema";
import type { OrderDeps } from "./deps";
import { getOrderForUser } from "./queries";
import { markPaid, type EventOutcome } from "./webhook";

/**
 * Asks Ascent directly whether a waiting order was paid, so delivery never depends on the
 * webhook alone (it cannot reach a local machine, and can be delayed in production).
 * Safe to call repeatedly: markPaid only lets one caller move the order to paid.
 */
export async function checkPayment(deps: OrderDeps, userId: string, orderId: string): Promise<EventOutcome> {
  const order = await getOrderForUser(deps.db, userId, orderId);
  if (!order || order.status !== "pending_payment") return { action: "none" };

  const [row] = await deps.db.select({ chargeId: orders.ascentChargeId }).from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  if (!row?.chargeId) return { action: "none" };

  const charge = await deps.ascent.getCharge(row.chargeId);
  if (charge.status !== "paid") return { action: "none" };
  return deps.db.transaction((tx) => markPaid(tx, orderId, deps.now()));
}
