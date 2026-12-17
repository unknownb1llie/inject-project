import { describe, expect, it } from "vitest";
import type { ListingAttrs } from "@/server/lzt/mappers";
import { listingBadge, listingFacts } from "./listing-facts";

const valorant: ListingAttrs = { kind: "valorant", rank: 12, rankTitle: "Gold 1", rankType: "ranked", level: 80, skins: 1234, agents: 15, knives: 1, region: "BR", vp: 0, inventoryValue: 0, skinIds: [] };
const steam: ListingAttrs = { kind: "steam", games: 96, level: 11, country: "Brazil", cs2PremierElo: 0, cs2RankId: 0, inventoryValue: 0, hasFaceit: false, limited: false, topGames: [{ appid: 730, title: "Counter-Strike 2", hours: 900, img: null }] };
const fortnite: ListingAttrs = { kind: "fortnite", skins: 134, pickaxes: 50, emotes: 80, gliders: 40, vbucks: 1050, level: 200, wins: 31, platform: "EpicPC", topSkins: [] };

describe("listingFacts", () => {
  it("shows skins, agents, level and region for valorant", () => {
    expect(listingFacts(valorant)).toEqual([
      { label: "Skins", value: "1.234" },
      { label: "Agentes", value: "15" },
      { label: "Nível", value: "80" },
      { label: "Região", value: "BR" },
    ]);
  });

  it("shows a dash for a missing premier rating on steam", () => {
    expect(listingFacts(steam).find((f) => f.label === "Premier")?.value).toBe("—");
  });

  it("shows v-bucks for fortnite", () => {
    expect(listingFacts(fortnite).find((f) => f.label === "V-Bucks")?.value).toBe("1.050");
  });
});

describe("listingBadge", () => {
  it("uses the rank for valorant, the most played game for steam and a count when fortnite has no named skins", () => {
    expect(listingBadge(valorant)).toBe("Gold 1");
    expect(listingBadge(steam)).toBe("Counter-Strike 2");
    expect(listingBadge(fortnite)).toBe("134 skins");
  });
});
