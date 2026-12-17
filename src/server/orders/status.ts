import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@/server/db/client";
import { orders, type OrderStatus } from "@/server/db/schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * Moves an order to `to` only if it is currently in one of `from`.
 * Returns true when this caller won the transition — the basis of every exactly-once step.
 */
export async function transition(
  db: Db | Tx,
  orderId: string,
  from: OrderStatus[],
  to: OrderStatus,
  now: Date,
  extra: Partial<Pick<typeof orders.$inferInsert, "paidAt" | "deliveredAt" | "failureReason">> = {},
): Promise<boolean> {
  const rows = await db
    .update(orders)
    .set({ status: to, updatedAt: now, ...extra })
    .where(and(eq(orders.id, orderId), inArray(orders.status, from)))
    .returning({ id: orders.id });
  return rows.length > 0;
}
