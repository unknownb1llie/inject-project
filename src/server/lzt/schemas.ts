import { z } from "zod";

/** LZT sends missing numeric stats as null; treat them as 0. */
const count = z.number().nullish().transform((v) => v ?? 0);
const text = z.string().nullish().transform((v) => v ?? "");

/** PHP-serialized lists arrive either as arrays or as index-keyed objects. */
const phpList = <T extends z.ZodType>(item: T) =>
  z
    .union([z.array(item), z.record(z.string(), item)])
    .nullish()
    .transform((v): z.output<T>[] => (v == null ? [] : Array.isArray(v) ? v : Object.values(v)));

export const lztItemSchema = z.looseObject({
  item_id: z.number().int().positive(),
  item_state: z.string().default("active"),
  title: text,
  title_en: z.string().nullish(),
  price: z.number().nonnegative(),
  price_currency: z.string(),
  item_origin: z.string(),
  guarantee_duration: count,

  riot_valorant_rank: count,
  valorantRankTitle: text,
  riot_valorant_rank_type: text,
  riot_valorant_level: count,
  riot_valorant_skin_count: count,
  riot_valorant_agent_count: count,
  riot_valorant_knife_count: count,
  riot_valorant_region: text,
  riot_valorant_wallet_vp: count,
  riot_valorant_inventory_value: count,
  valorantInventory: z.looseObject({ WeaponSkins: phpList(z.string()), Agent: phpList(z.string()), Buddy: phpList(z.string()) }).nullish(),

  steam_game_count: count,
  steam_level: count,
  steam_country: text,
  steam_cs2_premier_elo: count,
  steam_cs2_rank_id: count,
  steam_inv_value: count,
  steam_has_faceit: count,
  steam_is_limited: count,
  steam_full_games: z
    .looseObject({
      list: phpList(
        z.looseObject({
          appid: z.number(),
          title: z.string(),
          playtime_forever: count,
          img: z.string().nullish(),
        }),
      ),
    })
    .nullish(),

  epicgames_fortnite_skin_count: count,
  epicgames_fortnite_pickaxe_count: count,
  epicgames_fortnite_dance_count: count,
  epicgames_fortnite_glider_count: count,
  epicgames_fortnite_balance: count,
  epicgames_fortnite_level: count,
  epicgames_fortnite_lifetime_wins: count,
  epicgames_fortnite_platform: text,
  fortniteSkins: phpList(z.looseObject({ id: z.string(), title: z.string(), rarity: text })),
});
export type LztItem = z.output<typeof lztItemSchema>;

export const searchResponseSchema = z.looseObject({
  items: z.array(z.unknown()),
  hasNextPage: z.boolean().default(false),
  nextCursor: z.string().nullish(),
});

export const getItemResponseSchema = z.looseObject({ item: z.unknown() });

const credential = z.looseObject({ login: z.string().nullish(), password: z.string().nullish() });

export const fastBuyResponseSchema = z.looseObject({
  item: z.looseObject({
    loginData: credential,
    emailLoginData: credential.nullish(),
  }),
});

export const errorResponseSchema = z.looseObject({ errors: z.array(z.string()).min(1) });
