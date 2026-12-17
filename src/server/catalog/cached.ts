import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import type { Game } from "@/server/db/schema";
import { getGameStats, listLatest, listListings, listRegions, type ListingFilters } from "./queries";
import { type AgentInfo, type BuddyInfo, fetchAgentIndex, fetchBuddyIndex } from "./valorant-assets";
import { fetchSkinIndex, type SkinInfo } from "./valorant-skins";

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

async function storedSkinIndex(): Promise<Record<string, SkinInfo>> {
  "use cache";
  cacheLife("days");
  cacheTag("valorant-skins");
  return fetchSkinIndex();
}

/** Valorant skin names and icons keyed by skin uuid. Failures are not cached: the next request retries. */
export async function cachedSkinIndex(): Promise<Record<string, SkinInfo>> {
  try {
    return await storedSkinIndex();
  } catch (error) {
    console.error("[catalog] valorant skin index unavailable", { error });
    return {};
  }
}

async function storedAgentIndex(): Promise<Record<string, AgentInfo>> {
  "use cache";
  cacheLife("days");
  cacheTag("valorant-agents");
  return fetchAgentIndex();
}

async function storedBuddyIndex(): Promise<Record<string, BuddyInfo>> {
  "use cache";
  cacheLife("days");
  cacheTag("valorant-buddies");
  return fetchBuddyIndex();
}

/** Valorant agents keyed by uuid. Failures are not cached: the next request retries. */
export async function cachedAgentIndex(): Promise<Record<string, AgentInfo>> {
  try {
    return await storedAgentIndex();
  } catch (error) {
    console.error("[catalog] valorant agent index unavailable", { error });
    return {};
  }
}

/** Valorant gun buddies (chaveiros) keyed by uuid. Failures are not cached: the next request retries. */
export async function cachedBuddyIndex(): Promise<Record<string, BuddyInfo>> {
  try {
    return await storedBuddyIndex();
  } catch (error) {
    console.error("[catalog] valorant buddy index unavailable", { error });
    return {};
  }
}
