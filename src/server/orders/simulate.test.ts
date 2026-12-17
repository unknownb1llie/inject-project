import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { testDeps } from "../../../tests/fakes";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { createOrder } from "./create";
import { simulatePayment } from "./simulate";

async function status(id: string) {
  const [row] = await db().select({ status: orders.status }).from(orders).where(eq(orders.id, id));
  return row?.status;
}

beforeEach(async () => {
  await resetTestDb();
  await createTestUser("user_a");
  await createTestUser("user_b");
  await createTestListing(1, { costCents: 5000, priceCents: 6590 });
});

describe("simulatePayment", () => {
  it("pays the owner's pending order through the regular event path", async () => {
    const deps = testDeps();
    const created = await createOrder(deps, "user_a", 1);
    if (!created.ok) throw new Error(created.reason);
    expect(await simulatePayment(deps, "user_a", created.orderId)).toEqual({ action: "fulfill", orderId: created.orderId });
    expect(await status(created.orderId)).toBe("paid");
  });

  it("refuses an order that belongs to someone else", async () => {
    const deps = testDeps();
    const created = await createOrder(deps, "user_a", 1);
    if (!created.ok) throw new Error(created.reason);
    expect(await simulatePayment(deps, "user_b", created.orderId)).toBeNull();
    expect(await status(created.orderId)).toBe("pending_payment");
  });

  it("does nothing for an order that is not awaiting payment", async () => {
    const deps = testDeps();
    const created = await createOrder(deps, "user_a", 1);
    if (!created.ok) throw new Error(created.reason);
    await simulatePayment(deps, "user_a", created.orderId);
    expect(await simulatePayment(deps, "user_a", created.orderId)).toBeNull();
  });

  it("never runs in live mode", async () => {
    const deps = testDeps({ liveMode: true });
    await expect(simulatePayment(deps, "user_a", "00000000-0000-4000-8000-000000000000")).rejects.toThrow(/live/);
  });
});
