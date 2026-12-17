import { and, eq, notInArray, sql } from "drizzle-orm";
import type { Db } from "@/server/db/client";
import { listings, type Game } from "@/server/db/schema";
import type { LztClient } from "@/server/lzt/client";
import { mapItem, type NewListing } from "@/server/lzt/mappers";

export type SyncConfig = { margin: number; maxPriceCents: number; maxPages: number };
export type SyncDeps = { db: Db; lzt: LztClient };

/**
 * Pulls the newest sellable listings of one game from LZT into the catalog.
 * Listings not seen in a complete run are marked unavailable; a failed run changes nothing.
 */
export async function syncGame({ db, lzt }: SyncDeps, game: Game, cfg: SyncConfig): Promise<{ upserted: number; removed: number }> {
  const runStartedAt = new Date();
  // Largest LZT cost whose marked-up price still fits under the max.
  const maxCostCents = Math.floor((cfg.maxPriceCents - 90) / (1 + cfg.margin));

  const found = new Map<number, NewListing>();
  let cursor: string | null = null;
  for (let page = 0; page < cfg.maxPages; page++) {
    const result = await lzt.search(game, { cursor, maxCostCents });
    for (const item of result.items) {
      const listing = mapItem(game, item, cfg);
      if (listing) found.set(listing.itemId, listing);
    }
    cursor = result.nextCursor;
    if (!cursor) break;
  }

  return db.transaction(async (tx) => {
    const rows = [...found.values()];
    if (rows.length > 0) {
      await tx
        .insert(listings)
        .values(rows.map((r) => ({ ...r, available: true, syncedAt: runStartedAt })))
        .onConflictDoUpdate({
          target: listings.itemId,
          set: {
            title: sql`excluded.title`,
            costCents: sql`excluded.cost_cents`,
            priceCents: sql`excluded.price_cents`,
            origin: sql`excluded.origin`,
            guaranteeHours: sql`excluded.guarantee_hours`,
            attrs: sql`excluded.attrs`,
            available: true,
            syncedAt: runStartedAt,
          },
        });
    }
    // An empty run is more likely an upstream glitch than a sold-out catalog: keep what we have.
    if (rows.length === 0) return { upserted: 0, removed: 0 };
    const removed = await tx
      .update(listings)
      .set({ available: false })
      .where(and(eq(listings.game, game), eq(listings.available, true), notInArray(listings.itemId, [...found.keys()])))
      .returning({ itemId: listings.itemId });
    return { upserted: rows.length, removed: removed.length };
  });
}
