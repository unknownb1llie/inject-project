import { describe, expect, it } from "vitest";
import type { ListingAttrs } from "@/server/lzt/mappers";
import { listingMedia } from "./listing-media";

const valorant = (skinIds: string[]): ListingAttrs => ({ kind: "valorant", rank: 0, rankTitle: "Unrated", rankType: "", level: 1, skins: skinIds.length, agents: 0, knives: 0, region: "BR", vp: 0, inventoryValue: 0, skinIds });

describe("listingMedia", () => {
  it("uses known valorant skin icons and skips unknown or icon-less skins", () => {
    const index = { a: { name: "Reaver Vandal", icon: "https://media/a.png" }, b: { name: "Classic", icon: null } };
    expect(listingMedia(valorant(["a", "b", "zz"]), index, 4)).toEqual([{ src: "https://media/a.png", alt: "Reaver Vandal" }]);
  });

  it("builds fortnite outfit icons from cosmetic ids", () => {
    const attrs: ListingAttrs = { kind: "fortnite", skins: 1, pickaxes: 0, emotes: 0, gliders: 0, vbucks: 0, level: 1, wins: 0, platform: "", topSkins: [{ id: "cid_028_athena_commando_f", title: "Renegade Raider", rarity: "rare" }] };
    expect(listingMedia(attrs, {}, 4)).toEqual([{ src: "https://fortnite-api.com/images/cosmetics/br/cid_028_athena_commando_f/smallicon.png", alt: "Renegade Raider" }]);
  });

  it("uses steam game headers that exist, most played first", () => {
    const attrs: ListingAttrs = { kind: "steam", games: 2, level: 1, country: "", cs2PremierElo: 0, cs2RankId: 0, inventoryValue: 0, hasFaceit: false, limited: false, topGames: [{ appid: 730, title: "CS2", hours: 10, img: "https://nztcdn.com/steam/header/730.webp" }, { appid: 1, title: "X", hours: 1, img: null }] };
    expect(listingMedia(attrs, {}, 4)).toEqual([{ src: "https://nztcdn.com/steam/header/730.webp", alt: "CS2" }]);
  });

  it("respects the limit", () => {
    const index = Object.fromEntries(["a", "b", "c"].map((k) => [k, { name: k, icon: `https://m/${k}.png` }]));
    expect(listingMedia(valorant(["a", "b", "c"]), index, 2)).toHaveLength(2);
  });
});
