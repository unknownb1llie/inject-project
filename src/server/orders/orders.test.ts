import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { event, lztItem, testDeps } from "../../../tests/fakes";
import { db } from "@/server/db/client";
import { listings, orders } from "@/server/db/schema";
import { createOrder } from "./create";
import { fulfillOrder } from "./fulfill";
import { getCredentials, getOrder, listOrdersForUser } from "./queries";
import { sweepStuckOrders } from "./sweep";
import { handleAscentEvent } from "./webhook";

async function orderRow(id: string) {
  const [row] = await db().select().from(orders).where(eq(orders.id, id));
  return row;
}

async function placeOrder(deps: ReturnType<typeof testDeps>, userId = "user_a", listingId = 1) {
  const result = await createOrder(deps, { userId }, listingId);
  if (!result.ok) throw new Error(`createOrder failed: ${result.reason}`);
  return { orderId: result.orderId, chargeId: (await orderRow(result.orderId)).ascentChargeId ?? "" };
}

beforeEach(async () => {
  await resetTestDb();
  await createTestUser("user_a");
  await createTestUser("user_b");
  // cost R$ 50,00 → price R$ 65,90 at 30% margin, matching lztItem(…, 50).
  await createTestListing(1, { costCents: 5000, priceCents: 6590 });
  await createTestListing(2, { costCents: 5000, priceCents: 6590 });
});

describe("createOrder", () => {
  it("creates a pending order with a PIX charge for the server-side price", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    const row = await orderRow(orderId);
    expect(row).toMatchObject({ status: "pending_payment", priceCents: 6590, costCents: 5000, userId: "user_a", pixCopyPaste: `pix-${orderId}` });
    expect(deps.ascent.charges.get(chargeId)).toMatchObject({ orderId, amountCents: 6590 });
  });

  it("lets only one of two simultaneous buyers reserve the same listing", async () => {
    const deps = testDeps();
    const results = await Promise.all([createOrder(deps, { userId: "user_a" }, 1), createOrder(deps, { userId: "user_b" }, 1)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toEqual({ ok: false, reason: "listing_reserved" });
  });

  it("refuses and reprices when the LZT price went up", async () => {
    const deps = testDeps();
    deps.lzt.items.set(1, lztItem(1, 60));
    expect(await createOrder(deps, { userId: "user_a" }, 1)).toEqual({ ok: false, reason: "price_changed", newPriceCents: 7890 });
    const [listing] = await db().select().from(listings).where(eq(listings.itemId, 1));
    expect(listing.costCents).toBe(6000);
    expect(listing.priceCents).toBe(7890);
  });

  it("charges the advertised price when the LZT cost only drifted with the exchange rate", async () => {
    const deps = testDeps();
    deps.lzt.items.set(1, lztItem(1, 52.4));
    const { orderId, chargeId } = await placeOrder(deps);
    expect(await orderRow(orderId)).toMatchObject({ priceCents: 6590, costCents: 5240 });
    expect(deps.ascent.charges.get(chargeId)).toMatchObject({ amountCents: 6590 });
  });

  it("charges the advertised price when the LZT cost went down", async () => {
    const deps = testDeps();
    deps.lzt.items.set(1, lztItem(1, 48));
    const { orderId } = await placeOrder(deps);
    expect(await orderRow(orderId)).toMatchObject({ priceCents: 6590, costCents: 4800 });
  });

  it("marks the listing unavailable when LZT no longer sells it", async () => {
    const deps = testDeps();
    deps.lzt.items.set(1, null);
    expect(await createOrder(deps, { userId: "user_a" }, 1)).toEqual({ ok: false, reason: "unavailable" });
    const [listing] = await db().select().from(listings).where(eq(listings.itemId, 1));
    expect(listing.available).toBe(false);
  });

  it("keeps at most 3 open PIX per user by canceling the oldest one, releasing its account", async () => {
    const deps = testDeps();
    for (const id of [10, 11, 12, 13]) await createTestListing(id, { costCents: 5000, priceCents: 6590 });
    const first = await createOrder(deps, { userId: "user_a" }, 10);
    for (const id of [11, 12]) expect((await createOrder(deps, { userId: "user_a" }, id)).ok).toBe(true);

    expect((await createOrder(deps, { userId: "user_a" }, 13)).ok).toBe(true);

    if (!first.ok) throw new Error("first order failed");
    expect(await orderRow(first.orderId)).toMatchObject({ status: "canceled", failureReason: "replaced_by_newer_order" });
    expect((await createOrder(deps, { userId: "user_b" }, 10)).ok).toBe(true);
  });

  it("releases the listing when the charge cannot be created", async () => {
    const deps = testDeps();
    deps.ascent.failNextCharge = true;
    expect(await createOrder(deps, { userId: "user_a" }, 1)).toEqual({ ok: false, reason: "payment_unavailable" });
    expect((await createOrder(deps, { userId: "user_b" }, 1)).ok).toBe(true);
  });
});

describe("handleAscentEvent + fulfillOrder", () => {
  it("delivers encrypted credentials after payment", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    const outcome = await handleAscentEvent(deps, event("charge.paid", chargeId));
    expect(outcome).toEqual({ action: "fulfill", orderId });
    await fulfillOrder(deps, orderId);
    expect(await orderRow(orderId)).toMatchObject({ status: "delivered" });
    expect(await getCredentials(deps, { userId: "user_a", token: null }, orderId)).toEqual({ login: "login_1", password: "pw_1" });
    const [listing] = await db().select().from(listings).where(eq(listings.itemId, 1));
    expect(listing.available).toBe(false);
  });

  it("processes a re-delivered event only once", async () => {
    const deps = testDeps();
    const { chargeId } = await placeOrder(deps);
    const paid = event("charge.paid", chargeId, "evt_same");
    await handleAscentEvent(deps, paid);
    expect(await handleAscentEvent(deps, paid)).toEqual({ action: "duplicate" });
  });

  it("buys on LZT only once when fulfilment runs twice at the same time", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await Promise.all([fulfillOrder(deps, orderId), fulfillOrder(deps, orderId)]);
    expect(deps.lzt.buys).toEqual([1]);
  });

  it("refunds automatically when the account was sold in the meantime", async () => {
    const deps = testDeps();
    deps.lzt.buyScript.push({ kind: "sold", message: "This item is sold." });
    const { orderId, chargeId } = await placeOrder(deps);
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await fulfillOrder(deps, orderId);
    expect(deps.ascent.refunds).toEqual([{ chargeId, orderId }]);
    expect(await orderRow(orderId)).toMatchObject({ status: "refunded", failureReason: expect.stringContaining("sold") });
  });

  it("rebuys at the new LZT cost when it changed after payment but still leaves margin", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    deps.lzt.buyScript.push({ kind: "price_changed", message: "The price of the item has changed" });
    deps.lzt.items.set(1, lztItem(1, 53.1));
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await fulfillOrder(deps, orderId);
    expect(deps.lzt.buyPrices).toEqual([50, 53.1]);
    expect(deps.ascent.refunds).toHaveLength(0);
    expect(await orderRow(orderId)).toMatchObject({ status: "delivered", costCents: 5310 });
  });

  it("refunds when the LZT cost rose past the margin after payment", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    deps.lzt.buyScript.push({ kind: "price_changed", message: "The price of the item has changed" });
    deps.lzt.items.set(1, lztItem(1, 60));
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await fulfillOrder(deps, orderId);
    expect(deps.lzt.buys).toHaveLength(1);
    expect(deps.ascent.refunds).toEqual([{ chargeId, orderId }]);
    expect(await orderRow(orderId)).toMatchObject({ status: "refunded" });
  });

  it("retries retry_request and parks the order for review when retries run out, without refunding", async () => {
    const deps = testDeps({ maxBuyAttempts: 3 });
    deps.lzt.buyScript.push(...Array.from({ length: 3 }, () => ({ kind: "retry" as const, message: "retry_request" })));
    const { orderId, chargeId } = await placeOrder(deps);
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await fulfillOrder(deps, orderId);
    expect(deps.lzt.buys).toHaveLength(3);
    expect(deps.ascent.refunds).toHaveLength(0);
    expect(await orderRow(orderId)).toMatchObject({ status: "needs_attention" });
  });

  it("parks the order for review on an unknown LZT error, without refunding", async () => {
    const deps = testDeps();
    deps.lzt.buyScript.push({ kind: "error", message: "fetch failed" });
    const { orderId, chargeId } = await placeOrder(deps);
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await fulfillOrder(deps, orderId);
    expect(deps.ascent.refunds).toHaveLength(0);
    expect(await orderRow(orderId)).toMatchObject({ status: "needs_attention" });
  });

  it("still delivers when the customer pays after the order expired", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    await handleAscentEvent(deps, event("charge.expired", chargeId));
    expect(await orderRow(orderId)).toMatchObject({ status: "expired" });
    expect(await handleAscentEvent(deps, event("charge.paid", chargeId))).toEqual({ action: "fulfill", orderId });
    await fulfillOrder(deps, orderId);
    expect(await orderRow(orderId)).toMatchObject({ status: "delivered" });
  });

  it("refunds a late payment when someone else already reserved the listing", async () => {
    const deps = testDeps();
    const first = await placeOrder(deps, "user_a");
    await handleAscentEvent(deps, event("charge.expired", first.chargeId));
    await placeOrder(deps, "user_b");
    expect(await handleAscentEvent(deps, event("charge.paid", first.chargeId))).toEqual({ action: "refund", orderId: first.orderId });
    expect(await orderRow(first.orderId)).toMatchObject({ status: "refunding" });
  });

  it("ignores events from the other mode (test vs live)", async () => {
    const deps = testDeps();
    const { chargeId } = await placeOrder(deps);
    expect(await handleAscentEvent(deps, { ...event("charge.paid", chargeId), livemode: true })).toEqual({ action: "ignored" });
  });

  it("marks the order refunded when the refund completes", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    await db().update(orders).set({ status: "refunding" }).where(eq(orders.id, orderId));
    await handleAscentEvent(deps, event("refund.completed", chargeId));
    expect(await orderRow(orderId)).toMatchObject({ status: "refunded" });
  });
});

describe("order queries", () => {
  it("never returns another user's order or credentials", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps, "user_a");
    await handleAscentEvent(deps, event("charge.paid", chargeId));
    await fulfillOrder(deps, orderId);
    expect(await getOrder(db(), { userId: "user_b", token: null }, orderId)).toBeNull();
    expect(await getCredentials(deps, { userId: "user_b", token: null }, orderId)).toBeNull();
    expect(await listOrdersForUser(db(), "user_b")).toHaveLength(0);
    expect(await getOrder(db(), { userId: "user_a", token: null }, orderId)).toMatchObject({ id: orderId, status: "delivered" });
  });

  it("returns null for ids that are not uuids", async () => {
    expect(await getOrder(db(), { userId: "user_a", token: null }, "../etc")).toBeNull();
  });

  it("does not expose credentials before delivery", async () => {
    const deps = testDeps();
    const { orderId } = await placeOrder(deps);
    expect(await getCredentials(deps, { userId: "user_a", token: null }, orderId)).toBeNull();
  });
});

describe("sweepStuckOrders", () => {
  it("fulfils an order whose payment webhook never arrived", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    await deps.ascent.simulate(chargeId, "paid");
    await db().update(orders).set({ expiresAt: new Date(Date.now() - 10 * 60_000) }).where(eq(orders.id, orderId));
    await sweepStuckOrders(deps);
    expect(await orderRow(orderId)).toMatchObject({ status: "delivered" });
  });

  it("expires an unpaid order past its PIX validity", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await placeOrder(deps);
    const past = new Date(Date.now() - 10 * 60_000);
    await db().update(orders).set({ expiresAt: past }).where(eq(orders.id, orderId));
    const charge = deps.ascent.charges.get(chargeId);
    if (charge) charge.expiresAt = past;
    await sweepStuckOrders(deps);
    expect(await orderRow(orderId)).toMatchObject({ status: "expired" });
  });

  it("resumes paid orders whose background purchase never ran", async () => {
    const deps = testDeps();
    const { orderId } = await placeOrder(deps);
    await db().update(orders).set({ status: "paid", updatedAt: new Date(Date.now() - 5 * 60_000) }).where(eq(orders.id, orderId));
    await sweepStuckOrders(deps);
    expect(await orderRow(orderId)).toMatchObject({ status: "delivered" });
  });
});
