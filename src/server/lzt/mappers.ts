import type { Game } from "@/server/db/schema";
import { applyMargin, isSellable, toCents } from "@/server/pricing";
import type { LztItem } from "./schemas";

/** Only accounts registered or owned legitimately. Stolen/phished/brute origins are never sold. */
export const ALLOWED_ORIGINS = ["personal", "autoreg", "self_registration", "resale"] as const;

export type ValorantAttrs = {
  kind: "valorant";
  rank: number;
  rankTitle: string;
  rankType: string;
  level: number;
  skins: number;
  agents: number;
  knives: number;
  region: string;
  vp: number;
  inventoryValue: number;
  skinIds: string[];
  /** Absent on listings synced before agents and buddies were stored. */
  agentIds?: string[];
  buddyIds?: string[];
};

export type SteamAttrs = {
  kind: "steam";
  games: number;
  level: number;
  country: string;
  cs2PremierElo: number;
  cs2RankId: number;
  inventoryValue: number;
  hasFaceit: boolean;
  limited: boolean;
  topGames: { appid: number; title: string; hours: number; img: string | null }[];
};

export type FortniteAttrs = {
  kind: "fortnite";
  skins: number;
  pickaxes: number;
  emotes: number;
  gliders: number;
  vbucks: number;
  level: number;
  wins: number;
  platform: string;
  topSkins: { id: string; title: string; rarity: string }[];
};

export type ListingAttrs = ValorantAttrs | SteamAttrs | FortniteAttrs;

export type NewListing = {
  itemId: number;
  game: Game;
  title: string;
  costCents: number;
  priceCents: number;
  origin: string;
  guaranteeHours: number;
  attrs: ListingAttrs;
};

export type MapConfig = { margin: number; maxPriceCents: number };

const TOP = 24;
const MAX_BUDDIES = 48;
const RARITY_ORDER = ["mythic", "legendary", "dark", "icon", "marvel", "starwars", "dc", "gaminglegends", "epic", "superrare", "rare", "uncommon", "common"];

function rarityRank(rarity: string): number {
  const i = RARITY_ORDER.indexOf(rarity.toLowerCase());
  return i === -1 ? RARITY_ORDER.length : i;
}

function attrsFor(game: Game, item: LztItem): ListingAttrs {
  switch (game) {
    case "valorant":
      return {
        kind: "valorant",
        rank: item.riot_valorant_rank,
        rankTitle: item.valorantRankTitle || "Unrated",
        rankType: item.riot_valorant_rank_type,
        level: item.riot_valorant_level,
        skins: item.riot_valorant_skin_count,
        agents: item.riot_valorant_agent_count,
        knives: item.riot_valorant_knife_count,
        region: item.riot_valorant_region,
        vp: item.riot_valorant_wallet_vp,
        inventoryValue: item.riot_valorant_inventory_value,
        skinIds: (item.valorantInventory?.WeaponSkins ?? []).slice(0, TOP),
        agentIds: item.valorantInventory?.Agent ?? [],
        buddyIds: (item.valorantInventory?.Buddy ?? []).slice(0, MAX_BUDDIES),
      };
    case "steam":
      return {
        kind: "steam",
        games: item.steam_game_count,
        level: item.steam_level,
        country: item.steam_country,
        cs2PremierElo: item.steam_cs2_premier_elo,
        cs2RankId: item.steam_cs2_rank_id,
        inventoryValue: item.steam_inv_value,
        hasFaceit: item.steam_has_faceit > 0,
        limited: item.steam_is_limited > 0,
        topGames: (item.steam_full_games?.list ?? [])
          .toSorted((a, b) => b.playtime_forever - a.playtime_forever)
          .slice(0, 12)
          .map((g) => ({ appid: g.appid, title: g.title, hours: Math.round(g.playtime_forever / 60), img: g.img ?? null })),
      };
    case "fortnite":
      return {
        kind: "fortnite",
        skins: item.epicgames_fortnite_skin_count,
        pickaxes: item.epicgames_fortnite_pickaxe_count,
        emotes: item.epicgames_fortnite_dance_count,
        gliders: item.epicgames_fortnite_glider_count,
        vbucks: item.epicgames_fortnite_balance,
        level: item.epicgames_fortnite_level,
        wins: item.epicgames_fortnite_lifetime_wins,
        platform: item.epicgames_fortnite_platform,
        topSkins: item.fortniteSkins
          .toSorted((a, b) => rarityRank(a.rarity) - rarityRank(b.rarity))
          .slice(0, TOP)
          .map(({ id, title, rarity }) => ({ id, title, rarity })),
      };
  }
}

/** Turns an LZT item into a sellable listing, or null when it must not be sold. */
export function mapItem(game: Game, item: LztItem, cfg: MapConfig): NewListing | null {
  if (item.item_state !== "active") return null;
  if (item.price_currency.toLowerCase() !== "brl") return null;
  if (!(ALLOWED_ORIGINS as readonly string[]).includes(item.item_origin)) return null;

  const costCents = toCents(item.price);
  const priceCents = applyMargin(costCents, cfg.margin);
  if (costCents <= 0 || !isSellable(priceCents, cfg.maxPriceCents)) return null;

  return {
    itemId: item.item_id,
    game,
    title: (item.title_en || item.title || `Conta #${item.item_id}`).trim(),
    costCents,
    priceCents,
    origin: item.item_origin,
    guaranteeHours: Math.round(item.guarantee_duration / 3600),
    attrs: attrsFor(game, item),
  };
}
