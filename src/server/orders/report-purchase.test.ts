import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { event, fakeMeta, testDeps } from "../../../tests/fakes";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { runEventFollowUp } from "./after-event";
import { createOrder } from "./create";
import { createGiftCardOrder } from "./create-gift-card";
import { sweepStuckOrders } from "./sweep";
import { handleAscentEvent } from "./webhook";

const attribution = { metaFbp: "fb.1.1.2", metaFbc: "fb.1.1.abc", clientIp: "200.1.2.3", clientUserAgent: "UA" };
const guest = { guest: { name: "Ana", email: "ana@example.com" } };

async function row(id: string) {
  const [order] = await db().select().from(orders).where(eq(orders.id, id));
  return order;
}

async function pay(deps: ReturnType<typeof testDeps>, orderId: string, eventId?: string) {
  const { ascentChargeId } = await row(orderId);
  await runEventFollowUp(deps, await handleAscentEvent(deps, event("charge.paid", ascentChargeId ?? "", eventId)));
}

async function place(deps: ReturnType<typeof testDeps>) {
  const placed = await createOrder(deps, guest, 1, attribution);
  if (!placed.ok) throw new Error(placed.reason);
  return placed.orderId;
}

beforeEach(async () => {
  await resetTestDb();
  await createTestUser("user_a");
  await createTestListing(1, { costCents: 5000, priceCents: 6590 });
});

describe("purchase reporting", () => {
  it("reports a paid order once, then forgets the buyer's IP and browser", async () => {
    const meta = fakeMeta();
    const deps = testDeps({ meta });
    const orderId = await place(deps);
    expect(meta.purchases).toHaveLength(0);

    await pay(deps, orderId, "evt_1");
    await pay(deps, orderId, "evt_1");
    await sweepStuckOrders(deps);

    expect(meta.purchases).toHaveLength(1);
    expect(meta.purchases[0]).toMatchObject({ orderId, contentId: "1", valueCents: 6590, email: "ana@example.com", fbp: "fb.1.1.2", fbc: "fb.1.1.abc", clientIp: "200.1.2.3", clientUserAgent: "UA" });
    expect(await row(orderId)).toMatchObject({ status: "delivered", clientIp: null, clientUserAgent: null });
  });

  it("uses the account email and the VP package for signed-in VP orders", async () => {
    const meta = fakeMeta();
    const deps = testDeps({ meta });
    const placed = await createGiftCardOrder(deps, { userId: "user_a" }, 475, "Ace#BR1", attribution);
    if (!placed.ok) throw new Error(placed.reason);
    await pay(deps, placed.orderId);
    expect(meta.purchases).toMatchObject([{ contentId: "vp-475", email: "user_a@test.local" }]);
  });

  it("still delivers when Meta is down and retries in the sweep", async () => {
    const meta = fakeMeta();
    const deps = testDeps({ meta });
    const orderId = await place(deps);
    meta.failNext = true;
    await pay(deps, orderId);
    expect((await row(orderId)).status).toBe("delivered");
    expect(meta.purchases).toHaveLength(0);

    await sweepStuckOrders(deps);
    expect(meta.purchases).toHaveLength(1);
  });

  it("does not report a late payment that is refunded because the account was taken", async () => {
    const meta = fakeMeta();
    const deps = testDeps({ meta });
    const late = await place(deps);
    await db().update(orders).set({ status: "expired" }).where(eq(orders.id, late));
    await place(deps);

    await pay(deps, late);
    await sweepStuckOrders(deps);
    expect((await row(late)).status).toBe("refunded");
    expect(meta.purchases).toHaveLength(0);
  });

  it("delivers normally with Meta turned off", async () => {
    const deps = testDeps();
    const orderId = await place(deps);
    await pay(deps, orderId);
    expect((await row(orderId)).status).toBe("delivered");
  });
});
