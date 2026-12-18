import { and, eq, gt, inArray, isNotNull, isNull } from "drizzle-orm";
import { orderContentId, PURCHASE_REPORT_WINDOW_MS } from "@/lib/meta-pixel";
import { orders, user } from "@/server/db/schema";
import type { OrderDeps } from "./deps";

/**
 * Tells Meta about a paid order. Never throws: ads reporting must not affect delivery, and the
 * sweep retries what is still unsent. A rare double send is dropped by Meta through the event id.
 */
export async function reportPurchase(deps: OrderDeps, orderId: string): Promise<boolean> {
  if (!deps.meta) return false;
  try {
    const [row] = await deps.db
      .select({ order: orders, accountEmail: user.email })
      .from(orders)
      .leftJoin(user, eq(user.id, orders.userId))
      .where(and(eq(orders.id, orderId), isNull(orders.metaPurchaseSentAt)));
    // Meta rejects website events without a user agent (orders placed before tracking existed).
    if (!row?.order.paidAt || !row.order.clientUserAgent) return false;
    const { order, accountEmail } = row;
    const { paidAt, clientUserAgent } = row.order;

    await deps.meta.sendPurchase({
      orderId,
      contentId: orderContentId(order),
      valueCents: order.priceCents,
      paidAt,
      email: order.guestEmail ?? accountEmail,
      fbp: order.metaFbp,
      fbc: order.metaFbc,
      clientIp: order.clientIp,
      clientUserAgent,
    });
    // The buyer's IP and browser were kept only for this event.
    await deps.db.update(orders).set({ metaPurchaseSentAt: deps.now(), clientIp: null, clientUserAgent: null }).where(eq(orders.id, orderId));
    return true;
  } catch (error) {
    console.error("[meta] purchase event failed; sweep will retry", { orderId, error });
    return false;
  }
}

/** Retries recent sales Meta has not received. Refunded orders are left out. */
export async function reportUnsentPurchases(deps: OrderDeps): Promise<number> {
  if (!deps.meta) return 0;
  const unsent = await deps.db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        inArray(orders.status, ["paid", "purchasing", "delivered"]),
        isNull(orders.metaPurchaseSentAt),
        isNotNull(orders.clientUserAgent),
        gt(orders.paidAt, new Date(deps.now().getTime() - PURCHASE_REPORT_WINDOW_MS)),
      ),
    );
  const sent = await Promise.all(unsent.map((order) => reportPurchase(deps, order.id)));
  return sent.filter(Boolean).length;
}
