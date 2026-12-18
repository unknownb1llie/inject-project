import { afterEach, describe, expect, it, vi } from "vitest";
import { amountFromCents, isRecentPurchase, orderContentId, trackOncePerOrder } from "./meta-pixel";

function stubBrowser(localStorage: Pick<Storage, "getItem" | "setItem">) {
  const fbq = vi.fn();
  vi.stubGlobal("window", { fbq, localStorage });
  return fbq;
}

function memoryStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

const product = { contentId: "42", priceCents: 8990 };

afterEach(() => vi.unstubAllGlobals());

describe("meta pixel", () => {
  it("turns cents into a decimal amount", () => {
    expect(amountFromCents(8990)).toBe(89.9);
    expect(amountFromCents(1323)).toBe(13.23);
  });

  it("identifies accounts by listing and VP by package", () => {
    expect(orderContentId({ listingId: 42, giftCardVp: null })).toBe("42");
    expect(orderContentId({ listingId: null, giftCardVp: 475 })).toBe("vp-475");
  });

  it("sends a purchase once per order, even after a reload", () => {
    const fbq = stubBrowser(memoryStorage());
    trackOncePerOrder("Purchase", "order-1", product);
    trackOncePerOrder("Purchase", "order-1", product);
    expect(fbq).toHaveBeenCalledTimes(1);
    expect(fbq).toHaveBeenCalledWith("track", "Purchase", { content_ids: ["42"], content_type: "product", value: 89.9, currency: "BRL", num_items: 1 }, { eventID: "order-1" });
  });

  it("tracks different events and orders separately", () => {
    const fbq = stubBrowser(memoryStorage());
    trackOncePerOrder("InitiateCheckout", "order-1", product);
    trackOncePerOrder("Purchase", "order-1", product);
    trackOncePerOrder("Purchase", "order-2", product);
    expect(fbq).toHaveBeenCalledTimes(3);
  });

  it("still tracks when storage is blocked", () => {
    const denied = () => {
      throw new Error("denied");
    };
    const fbq = stubBrowser({ getItem: denied, setItem: denied });
    trackOncePerOrder("Purchase", "order-1", product);
    expect(fbq).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the pixel is not loaded", () => {
    vi.stubGlobal("window", { localStorage: memoryStorage() });
    expect(() => trackOncePerOrder("Purchase", "order-1", product)).not.toThrow();
  });

  it("ignores purchases reopened long after the payment", () => {
    const now = new Date("2026-12-18T12:00:00Z");
    expect(isRecentPurchase(null, now)).toBe(true);
    expect(isRecentPurchase(new Date("2026-12-18T11:00:00Z"), now)).toBe(true);
    expect(isRecentPurchase(new Date("2026-12-16T11:00:00Z"), now)).toBe(false);
  });
});
