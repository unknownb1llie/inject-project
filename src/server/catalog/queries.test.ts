import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, createTestUser, resetTestDb } from "../../../tests/db";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema";
import { getListing, listListings } from "./queries";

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
});
