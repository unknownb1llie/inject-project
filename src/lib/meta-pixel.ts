export const META_PIXEL_ID = "1172002455190505";

export type TrackedProduct = { contentId: string; priceCents: number };
type OrderEvent = "InitiateCheckout" | "Purchase";
type PixelEvent = "ViewContent" | OrderEvent;

declare global {
  interface Window {
    fbq?: (command: "track", event: PixelEvent, params?: object, options?: { eventID: string }) => void;
  }
}

/** Meta matches browser and server events for 48 h; older payments are never reported again. */
export const PURCHASE_REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Meta expects reais with decimals; everything else in the store is in cents. */
export const amountFromCents = (cents: number) => cents / 100;

export const giftCardContentId = (vp: number) => `vp-${vp}`;

export function orderContentId(order: { listingId: number | null; giftCardVp: number | null }): string {
  return order.giftCardVp === null ? String(order.listingId) : giftCardContentId(order.giftCardVp);
}

/** Event data shared by the browser pixel and the Conversions API. */
export function productData({ contentId, priceCents }: TrackedProduct) {
  return { content_ids: [contentId], content_type: "product", value: amountFromCents(priceCents), currency: "BRL" };
}

/** True while a payment may still be reported; an unpaid order always may. */
export function isRecentPurchase(paidAt: Date | null, now = new Date()): boolean {
  return paidAt === null || now.getTime() - paidAt.getTime() < PURCHASE_REPORT_WINDOW_MS;
}

export function trackViewContent(product: TrackedProduct): void {
  window.fbq?.("track", "ViewContent", productData(product));
}

/** Sends an order event once per browser, surviving reloads. */
export function trackOncePerOrder(event: OrderEvent, orderId: string, product: TrackedProduct): void {
  if (!window.fbq) return;
  const key = `inject_pixel_${event}_${orderId}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch (error) {
    // Storage blocked by the browser: Meta still drops repeats by eventID.
    console.warn("[pixel] storage unavailable", { error });
  }
  window.fbq("track", event, { ...productData(product), num_items: 1 }, { eventID: orderId });
}
