import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { testDeps } from "../../../tests/fakes";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { checkPayment } from "./check-payment";
import { createOrder } from "./create";

async function status(id: string) {
  const [row] = await db().select({ status: orders.status, chargeId: orders.ascentChargeId }).from(orders).where(eq(orders.id, id));
  return row;
}

async function place(deps: ReturnType<typeof testDeps>) {
  const result = await createOrder(deps, { userId: "user_a" }, 1);
  if (!result.ok) throw new Error(result.reason);
  return { orderId: result.orderId, chargeId: (await status(result.orderId)).chargeId ?? "" };
}

beforeEach(async () => {
  await resetTestDb();
  await createTestUser("user_a");
  await createTestUser("user_b");
  await createTestListing(1, { costCents: 5000, priceCents: 6590 });
});

describe("checkPayment", () => {
  it("marks the order paid when Ascent says the charge was paid, even without a webhook", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await place(deps);
    await deps.ascent.simulate(chargeId, "paid");

    expect(await checkPayment(deps, { userId: "user_a", token: null }, orderId)).toEqual({ action: "fulfill", orderId });
    expect((await status(orderId)).status).toBe("paid");
  });

  it("returns fulfil only once when checked repeatedly", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await place(deps);
    await deps.ascent.simulate(chargeId, "paid");

    const outcomes = await Promise.all([checkPayment(deps, { userId: "user_a", token: null }, orderId), checkPayment(deps, { userId: "user_a", token: null }, orderId)]);
    expect(outcomes.filter((o) => o.action === "fulfill")).toHaveLength(1);
  });

  it("does nothing while the charge is still pending", async () => {
    const deps = testDeps();
    const { orderId } = await place(deps);
    expect(await checkPayment(deps, { userId: "user_a", token: null }, orderId)).toEqual({ action: "none" });
    expect((await status(orderId)).status).toBe("pending_payment");
  });

  it("ignores orders of other users", async () => {
    const deps = testDeps();
    const { orderId, chargeId } = await place(deps);
    await deps.ascent.simulate(chargeId, "paid");
    expect(await checkPayment(deps, { userId: "user_b", token: null }, orderId)).toEqual({ action: "none" });
    expect((await status(orderId)).status).toBe("pending_payment");
  });
});
