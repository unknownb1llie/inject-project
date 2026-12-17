import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { getGameStats, getListing, listLatest, listListings } from "./queries";

describe("catalog queries", () => {
  beforeEach(async () => {
    await resetTestDb();
    await createTestUser("user_a");
    await createTestListing(1, { priceCents: 9990 });
    await createTestListing(2, { priceCents: 2990 });
    await createTestListing(3, { priceCents: 4990, available: false });
    await createTestListing(4, { priceCents: 5990, game: "steam" });
  });

  it("lists only available listings of the game, cheapest first when asked", async () => {
    const page = await listListings(db(), "valorant", { sort: "price_asc" });
    expect(page.items.map((i) => i.itemId)).toEqual([2, 1]);
    expect(page.total).toBe(2);
  });

  it("hides listings reserved by an active order", async () => {
    await db().insert(orders).values({ userId: "user_a", listingId: 2, game: "valorant", title: "x", priceCents: 2990, costCents: 2000 });
    const page = await listListings(db(), "valorant", { sort: "price_asc" });
    expect(page.items.map((i) => i.itemId)).toEqual([1]);
  });

  it("filters by price range in cents", async () => {
    const page = await listListings(db(), "valorant", { sort: "price_asc", minPriceCents: 5000 });
    expect(page.items.map((i) => i.itemId)).toEqual([1]);
  });

  it("filters by a minimum numeric attribute", async () => {
    const page = await listListings(db(), "valorant", { sort: "price_asc", minSkins: 21 });
    expect(page.items).toHaveLength(0);
  });

  it("returns a listing with its reservation state", async () => {
    expect(await getListing(db(), 1)).toMatchObject({ itemId: 1, purchasable: true });
    expect(await getListing(db(), 3)).toMatchObject({ itemId: 3, purchasable: false });
    expect(await getListing(db(), 404)).toBeNull();
  });

  it("summarises each game with count and cheapest price, ignoring reserved and unavailable", async () => {
    await db().insert(orders).values({ userId: "user_a", listingId: 2, game: "valorant", title: "x", priceCents: 2990, costCents: 2000 });
    expect(await getGameStats(db())).toEqual({
      valorant: { count: 1, fromCents: 9990 },
      steam: { count: 1, fromCents: 5990 },
      fortnite: { count: 0, fromCents: null },
    });
  });

  it("lists the latest purchasable listings across games", async () => {
    const latest = await listLatest(db(), 10);
    expect(latest.map((l) => l.itemId).sort()).toEqual([1, 2, 4]);
  });

  it("interleaves games so one busy game does not fill the shelf", async () => {
    for (const id of [10, 11, 12, 13]) await createTestListing(id, { game: "fortnite" });
    const latest = await listLatest(db(), 3);
    expect(new Set(latest.map((l) => l.game))).toEqual(new Set(["valorant", "steam", "fortnite"]));
  });
});
