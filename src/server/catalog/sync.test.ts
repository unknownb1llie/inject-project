import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestListing, resetTestDb } from "../../../tests/db";
import { db } from "@/server/db/client";
import { listings } from "@/server/db/schema";
import type { LztClient, SearchPage } from "@/server/lzt/client";
import valorant from "@/server/lzt/fixtures/valorant.json";
import { lztItemSchema } from "@/server/lzt/schemas";
import { syncGame } from "./sync";

const items = valorant.map((raw) => lztItemSchema.parse(raw));
const cfg = { margin: 0.3, maxPriceCents: 100000, maxPages: 5 };

function fakeLzt(pages: (SearchPage | Error)[]): LztClient & { searches: number } {
  const client = {
    searches: 0,
    async search() {
      const page = pages[client.searches++];
      if (!page) throw new Error("no more pages");
      if (page instanceof Error) throw page;
      return page;
    },
    async getItem() {
      return null;
    },
    async fastBuy() {
      return { kind: "error" as const, message: "unused" };
    },
  };
  return client;
}

describe("syncGame", () => {
  beforeEach(resetTestDb);

  it("upserts every sellable item across pages", async () => {
    const lzt = fakeLzt([
      { items: items.slice(0, 5), nextCursor: "c1" },
      { items: items.slice(5, 8), nextCursor: null },
    ]);
    const result = await syncGame({ db: db(), lzt }, "valorant", cfg);
    expect(result.upserted).toBe(8);
    expect(lzt.searches).toBe(2);
    const rows = await db().select().from(listings);
    expect(rows).toHaveLength(8);
    expect(rows.every((r) => r.available && r.priceCents % 100 === 90)).toBe(true);
  });

  it("stops at maxPages", async () => {
    const lzt = fakeLzt([
      { items: items.slice(0, 1), nextCursor: "a" },
      { items: items.slice(1, 2), nextCursor: "b" },
      { items: items.slice(2, 3), nextCursor: "c" },
    ]);
    await syncGame({ db: db(), lzt }, "valorant", { ...cfg, maxPages: 2 });
    expect(lzt.searches).toBe(2);
  });

  it("never stores stolen-origin items", async () => {
    const phished = { ...items[0], item_origin: "phishing" };
    await syncGame({ db: db(), lzt: fakeLzt([{ items: [phished], nextCursor: null }]) }, "valorant", cfg);
    expect(await db().select().from(listings)).toHaveLength(0);
  });

  it("marks listings missing from a complete run as unavailable", async () => {
    await createTestListing(999_001);
    const result = await syncGame({ db: db(), lzt: fakeLzt([{ items: items.slice(0, 2), nextCursor: null }]) }, "valorant", cfg);
    expect(result.removed).toBe(1);
    const [stale] = await db().select().from(listings).where(eq(listings.itemId, 999_001));
    expect(stale.available).toBe(false);
  });

  it("keeps the catalog untouched when LZT fails mid-run", async () => {
    await createTestListing(999_001);
    const lzt = fakeLzt([{ items: items.slice(0, 2), nextCursor: "next" }, new Error("LZT down")]);
    await expect(syncGame({ db: db(), lzt }, "valorant", cfg)).rejects.toThrow("LZT down");
    const [kept] = await db().select().from(listings).where(eq(listings.itemId, 999_001));
    expect(kept.available).toBe(true);
  });

  it("keeps the catalog when a run finds nothing sellable", async () => {
    await createTestListing(999_001);
    await syncGame({ db: db(), lzt: fakeLzt([{ items: [], nextCursor: null }]) }, "valorant", cfg);
    const [kept] = await db().select().from(listings).where(eq(listings.itemId, 999_001));
    expect(kept.available).toBe(true);
  });

  it("only touches listings of the synced game", async () => {
    await createTestListing(999_002, { game: "steam" });
    await syncGame({ db: db(), lzt: fakeLzt([{ items: items.slice(0, 1), nextCursor: null }]) }, "valorant", cfg);
    const [steam] = await db().select().from(listings).where(eq(listings.itemId, 999_002));
    expect(steam.available).toBe(true);
  });
});
