import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { db } from "@/server/db/client";
import { orders, type OrderStatus, webhookEvents } from "@/server/db/schema";
import { listRecentSales } from "./queries";

const now = new Date("2026-12-17T12:00:00Z");
const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);

async function insertOrder(listingId: number, status: OrderStatus, deliveredAt: Date | null) {
  await db().insert(orders).values({ userId: "user_a", listingId, game: "valorant", title: `Conta ${listingId}`, priceCents: 6590, costCents: 5000, status, deliveredAt });
}

beforeEach(async () => {
  await resetTestDb();
  await createTestUser("user_a");
  for (const id of [1, 2, 3, 4, 5]) await createTestListing(id);
});

describe("listRecentSales", () => {
  it("lists only delivered orders from the last 7 days, newest first, without buyer data", async () => {
    await insertOrder(1, "delivered", minutesAgo(30));
    await insertOrder(2, "delivered", minutesAgo(5));
    await insertOrder(3, "pending_payment", null);
    await insertOrder(4, "refunded", null);
    await insertOrder(5, "delivered", minutesAgo(8 * 24 * 60));

    const sales = await listRecentSales(db(), now, 10);

    expect(sales).toEqual([
      { game: "valorant", title: "Conta 2", priceCents: 6590, soldAt: minutesAgo(5).toISOString() },
      { game: "valorant", title: "Conta 1", priceCents: 6590, soldAt: minutesAgo(30).toISOString() },
    ]);
  });

  it("never shows orders paid with the test-mode simulation", async () => {
    await db().insert(orders).values({ userId: "user_a", listingId: 1, game: "valorant", title: "Simulada", priceCents: 6590, costCents: 5000, status: "delivered", deliveredAt: minutesAgo(1), ascentChargeId: "chg_sim" });
    await db().insert(webhookEvents).values({ eventId: "sim_chg_sim", type: "charge.paid" });
    await db().insert(orders).values({ userId: "user_a", listingId: 2, game: "valorant", title: "Real", priceCents: 6590, costCents: 5000, status: "delivered", deliveredAt: minutesAgo(2), ascentChargeId: "chg_real" });

    expect((await listRecentSales(db(), now, 10)).map((s) => s.title)).toEqual(["Real"]);
  });

  it("respects the limit", async () => {
    for (const id of [1, 2, 3]) await insertOrder(id, "delivered", minutesAgo(id));
    expect(await listRecentSales(db(), now, 2)).toHaveLength(2);
  });
});
