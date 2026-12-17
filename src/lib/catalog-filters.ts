import { z } from "zod";
import type { ListingFilters } from "@/server/catalog/queries";
import type { GameSlug } from "./format";

export type SearchParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const positiveInt = (max: number) => z.coerce.number().int().min(1).max(max).optional().catch(undefined);

const schema = z.object({
  sort: z.enum(["recent", "price_asc", "price_desc"]).catch("recent"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  min: positiveInt(100_000),
  max: positiveInt(100_000),
  skins: positiveInt(10_000),
  games: positiveInt(10_000),
  vbucks: positiveInt(1_000_000),
  region: z.string().regex(/^[A-Za-z]{2,8}$/).optional().catch(undefined),
});

/** Catalog filters from the URL. Bad values fall back to "no filter" instead of erroring: links get shared and edited by hand. */
export function parseListingFilters(game: GameSlug, params: SearchParams): ListingFilters {
  const raw = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, firstParam(params[k])]));
  const p = schema.parse(raw);
  const filters: ListingFilters = { sort: p.sort, page: p.page };
  if (p.min) filters.minPriceCents = p.min * 100;
  if (p.max) filters.maxPriceCents = p.max * 100;
  if (game !== "steam" && p.skins) filters.minSkins = p.skins;
  if (game === "steam" && p.games) filters.minGames = p.games;
  if (game === "fortnite" && p.vbucks) filters.minVbucks = p.vbucks;
  if (game === "valorant" && p.region) filters.region = p.region;
  return filters;
}

/** Link to the same catalog with one param changed; any change other than paging returns to page 1. */
export function filterHref(path: string, current: SearchParams, change: Record<string, string | null>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(current)) {
    const value = firstParam(v);
    if (value !== undefined && !(k === "page" && !("page" in change))) params.set(k, value);
  }
  for (const [k, v] of Object.entries(change)) {
    if (v === null) params.delete(k);
    else params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}
