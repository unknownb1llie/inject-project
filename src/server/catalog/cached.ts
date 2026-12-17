import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import type { Game } from "@/server/db/schema";
import { getGameStats, listLatest, listListings, listRegions, type ListingFilters } from "./queries";
import { buildSkinIndex, type SkinInfo } from "./valorant-skins";

/** Expires under 5 minutes, so it is never prerendered at build time (no DB needed to build). */
const catalogLife = { stale: 30, revalidate: 60, expire: 240 };

export async function cachedGameStats() {
  "use cache";
  cacheLife(catalogLife);
  cacheTag("catalog");
  return getGameStats(db());
}

export async function cachedLatest(limit: number) {
  "use cache";
  cacheLife(catalogLife);
  cacheTag("catalog");
  return listLatest(db(), limit);
}

export async function cachedListings(game: Game, filters: ListingFilters) {
  "use cache";
  cacheLife(catalogLife);
  cacheTag("catalog");
  return listListings(db(), game, filters);
}

export async function cachedRegions(game: Game) {
  "use cache";
  cacheLife(catalogLife);
  cacheTag("catalog");
  return listRegions(db(), game);
}

/** Valorant skin names and icons from valorant-api.com, keyed by skin uuid. Empty on failure. */
export async function cachedSkinIndex(): Promise<Record<string, SkinInfo>> {
  "use cache";
  cacheLife("days");
  try {
    const res = await fetch("https://valorant-api.com/v1/weapons/skins?language=pt-BR", { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Object.fromEntries(buildSkinIndex(await res.json()));
  } catch (error) {
    console.error("[catalog] valorant skin index unavailable", { error });
    return {};
  }
}
