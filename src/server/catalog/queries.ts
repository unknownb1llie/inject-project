import { and, asc, desc, eq, gte, inArray, lte, notExists, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/server/db/client";
import { ACTIVE_ORDER_STATUSES, listings, orders, type Game } from "@/server/db/schema";

export const PAGE_SIZE = 30;

export type ListingSort = "recent" | "price_asc" | "price_desc";

export type ListingFilters = {
  sort: ListingSort;
  page?: number;
  minPriceCents?: number;
  maxPriceCents?: number;
  /** valorant/fortnite: skins; steam: games. */
  minSkins?: number;
  minGames?: number;
  minVbucks?: number;
  region?: string;
};

export type Listing = typeof listings.$inferSelect;

const notReserved = (db: Db) =>
  notExists(
    db
      .select({ one: sql`1` })
      .from(orders)
      .where(and(eq(orders.listingId, listings.itemId), inArray(orders.status, [...ACTIVE_ORDER_STATUSES]))),
  );

const attrInt = (key: string) => sql`(${listings.attrs}->>${key})::int`;

export async function listListings(db: Db, game: Game, filters: ListingFilters): Promise<{ items: Listing[]; total: number; page: number; pages: number }> {
  const where: SQL[] = [eq(listings.game, game), eq(listings.available, true), notReserved(db)];
  if (filters.minPriceCents) where.push(gte(listings.priceCents, filters.minPriceCents));
  if (filters.maxPriceCents) where.push(lte(listings.priceCents, filters.maxPriceCents));
  if (filters.minSkins) where.push(gte(attrInt("skins"), filters.minSkins));
  if (filters.minGames) where.push(gte(attrInt("games"), filters.minGames));
  if (filters.minVbucks) where.push(gte(attrInt("vbucks"), filters.minVbucks));
  if (filters.region) where.push(eq(sql`${listings.attrs}->>'region'`, filters.region));

  const order =
    filters.sort === "price_asc" ? [asc(listings.priceCents)] : filters.sort === "price_desc" ? [desc(listings.priceCents)] : [desc(listings.syncedAt), desc(listings.itemId)];
  const page = Math.max(1, filters.page ?? 1);

  const [items, [{ total }]] = await Promise.all([
    db
      .select()
      .from(listings)
      .where(and(...where))
      .orderBy(...order, asc(listings.itemId))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: sql<number>`count(*)::int` }).from(listings).where(and(...where)),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getListing(db: Db, itemId: number): Promise<(Listing & { purchasable: boolean }) | null> {
  const [row] = await db
    .select({ listing: listings, reserved: sql<boolean>`not ${notReserved(db)}` })
    .from(listings)
    .where(eq(listings.itemId, itemId));
  if (!row) return null;
  return { ...row.listing, purchasable: row.listing.available && !row.reserved };
}

/** Distinct regions present in a game's catalog, for the filter UI. */
export async function listRegions(db: Db, game: Game): Promise<string[]> {
  const rows = await db
    .selectDistinct({ region: sql<string>`${listings.attrs}->>'region'` })
    .from(listings)
    .where(and(eq(listings.game, game), eq(listings.available, true)));
  return rows.map((r) => r.region).filter(Boolean).sort();
}

export type GameStats = Record<Game, { count: number; fromCents: number | null }>;

export async function getGameStats(db: Db): Promise<GameStats> {
  const rows = await db
    .select({ game: listings.game, count: sql<number>`count(*)::int`, fromCents: sql<number | null>`min(${listings.priceCents})::int` })
    .from(listings)
    .where(and(eq(listings.available, true), notReserved(db)))
    .groupBy(listings.game);
  const stats: GameStats = { valorant: { count: 0, fromCents: null }, steam: { count: 0, fromCents: null }, fortnite: { count: 0, fromCents: null } };
  for (const row of rows) stats[row.game] = { count: row.count, fromCents: row.fromCents };
  return stats;
}

/** Newest purchasable listings, taken round-robin per game so one busy game does not fill the shelf. */
export async function listLatest(db: Db, limit: number): Promise<Listing[]> {
  const rank = sql<number>`row_number() over (partition by ${listings.game} order by ${listings.syncedAt} desc, ${listings.itemId} desc)`.as("rank");
  const ranked = db
    .select({ itemId: listings.itemId, rank })
    .from(listings)
    .where(and(eq(listings.available, true), notReserved(db)))
    .as("ranked");
  const rows = await db
    .select({ listing: listings })
    .from(ranked)
    .innerJoin(listings, eq(listings.itemId, ranked.itemId))
    .orderBy(asc(ranked.rank), asc(listings.game))
    .limit(limit);
  return rows.map((r) => r.listing);
}
