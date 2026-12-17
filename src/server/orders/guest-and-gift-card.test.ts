import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { event, testDeps } from "../../../tests/fakes";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { checkPayment } from "./check-payment";
import { createOrder } from "./create";
import { createGiftCardOrder } from "./create-gift-card";
import { fulfillOrder } from "./fulfill";
import { getOrder, listRecentSales } from "./queries";
import { sweepStuckOrders } from "./sweep";
import { handleAscentEvent } from "./webhook";

const guest = { guest: { name: "Ana Souza", email: "ana@mail.com" } };
const noAccess = { userId: null, token: null };

async function row(id: string) {
  const [r] = await db().select().from(orders).where(eq(orders.id, id));
  return r;
}

beforeEach(async () => {
  await resetTestDb();
  await createTestUser("user_a");
  await createTestListing(1, { costCents: 5000, priceCents: 6590 });
});

describe("guest checkout", () => {
  it("stores the guest's name and email, and only the guest's token opens the order", async () => {
    const deps = testDeps();
    const result = await createOrder(deps, guest, 1);
    if (!result.ok || !result.accessToken) throw new Error("expected a guest order with a token");

    expect(await row(result.orderId)).toMatchObject({ userId: null, guestName: "Ana Souza", guestEmail: "ana@mail.com", kind: "account" });
    expect((await row(result.orderId)).accessTokenHash).not.toBe(result.accessToken);
    expect(await getOrder(db(), { userId: null, token: result.accessToken }, result.orderId)).toMatchObject({ id: result.orderId });
    expect(await getOrder(db(), { userId: null, token: "wrong" }, result.orderId)).toBeNull();
    expect(await getOrder(db(), noAccess, result.orderId)).toBeNull();
    expect(await getOrder(db(), { userId: "user_a", token: null }, result.orderId)).toBeNull();
  });

  it("lets the guest's checkout confirm the payment with the token", async () => {
    const deps = testDeps();
    const result = await createOrder(deps, guest, 1);
    if (!result.ok || !result.accessToken) throw new Error("expected a guest order");
    await deps.ascent.simulate((await row(result.orderId)).ascentChargeId ?? "", "paid");
    expect(await checkPayment(deps, { userId: null, token: result.accessToken }, result.orderId)).toEqual({ action: "fulfill", orderId: result.orderId });
  });

  it("gives signed-in buyers no token", async () => {
    const result = await createOrder(testDeps(), { userId: "user_a" }, 1);
    expect(result).toMatchObject({ ok: true, accessToken: null });
  });
});

describe("gift card orders", () => {
  it("charges the package price and holds no listing", async () => {
    const deps = testDeps();
    const result = await createGiftCardOrder(deps, guest, 1000, "Ace#BR1");
    if (!result.ok) throw new Error(result.reason);
    const order = await row(result.orderId);
    expect(order).toMatchObject({ kind: "gift_card", giftCardVp: 1000, riotId: "Ace#BR1", listingId: null, priceCents: 2723, game: "valorant", title: "1000 VP" });
    expect(deps.ascent.charges.get(order.ascentChargeId ?? "")).toMatchObject({ amountCents: 2723 });
  });

  it("refuses unknown packages", async () => {
    expect(await createGiftCardOrder(testDeps(), guest, 123, "Ace#BR1")).toEqual({ ok: false, reason: "not_found" });
  });

  it("waits for manual delivery after payment: never buys on LZT, not even from the sweep", async () => {
    const deps = testDeps({ now: () => new Date(Date.now() + 10 * 60_000) });
    const result = await createGiftCardOrder(deps, { userId: "user_a" }, 475, "Ace#BR1");
    if (!result.ok) throw new Error(result.reason);
    const outcome = await handleAscentEvent(deps, event("charge.paid", (await row(result.orderId)).ascentChargeId ?? ""));
    expect(outcome).toEqual({ action: "fulfill", orderId: result.orderId });

    await fulfillOrder(deps, result.orderId);
    await sweepStuckOrders(deps);

    expect(deps.lzt.buys).toEqual([]);
    expect(await row(result.orderId)).toMatchObject({ status: "paid" });
  });

  it("is not shown as a sold account in the sales toast", async () => {
    const result = await createGiftCardOrder(testDeps(), guest, 475, "Ace#BR1");
    if (!result.ok) throw new Error(result.reason);
    await db().update(orders).set({ status: "delivered", deliveredAt: new Date() }).where(eq(orders.id, result.orderId));
    expect(await listRecentSales(db(), new Date(), 10)).toEqual([]);
  });
});
