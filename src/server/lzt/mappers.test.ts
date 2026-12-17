import { describe, expect, it } from "vitest";
import fortnite from "./fixtures/fortnite.json";
import steam from "./fixtures/steam.json";
import valorant from "./fixtures/valorant.json";
import { mapItem, type MapConfig } from "./mappers";
import { lztItemSchema } from "./schemas";

const cfg: MapConfig = { margin: 0.3, maxPriceCents: 100000 };
const parse = (raw: unknown) => lztItemSchema.parse(raw);

describe("mapItem", () => {
  it("maps a valorant item with rank, skins and region", () => {
    const raw = valorant[0];
    const listing = mapItem("valorant", parse(raw), cfg);
    expect(listing).not.toBeNull();
    expect(listing?.itemId).toBe(raw.item_id);
    expect(listing?.game).toBe("valorant");
    expect(listing?.costCents).toBe(Math.round(raw.price * 100));
    expect(listing?.priceCents).toBeGreaterThan(listing?.costCents ?? 0);
    expect((listing?.priceCents ?? 0) % 100).toBe(90);
    expect(listing?.attrs).toMatchObject({
      kind: "valorant",
      skins: raw.riot_valorant_skin_count,
      region: raw.riot_valorant_region,
      rankTitle: raw.valorantRankTitle,
    });
  });

  it("reads valorant weapon skins whether LZT sends an array or an index-keyed object", () => {
    const asObject = valorant.find((i) => !Array.isArray(i.valorantInventory?.WeaponSkins));
    const asArray = valorant.find((i) => Array.isArray(i.valorantInventory?.WeaponSkins) && i.valorantInventory.WeaponSkins.length > 0);
    for (const raw of [asObject, asArray]) {
      const listing = mapItem("valorant", parse(raw), cfg);
      expect(listing?.attrs.kind === "valorant" && listing.attrs.skinIds.length).toBeGreaterThan(0);
    }
  });

  it("keeps the agents and buddies a valorant account owns", () => {
    const raw = { ...valorant[0], valorantInventory: { WeaponSkins: [], Agent: ["agent-1", "agent-2"], Buddy: { 0: "buddy-1" } } };
    const listing = mapItem("valorant", parse(raw), cfg);
    expect(listing?.attrs).toMatchObject({ agentIds: ["agent-1", "agent-2"], buddyIds: ["buddy-1"] });
  });

  it("maps a steam item with game count and top games by playtime", () => {
    const raw = steam[0];
    const listing = mapItem("steam", parse(raw), cfg);
    expect(listing?.attrs).toMatchObject({ kind: "steam", games: raw.steam_game_count, level: raw.steam_level, country: raw.steam_country });
    const top = listing?.attrs.kind === "steam" ? listing.attrs.topGames : [];
    expect(top.length).toBeGreaterThan(0);
    expect(top[0]).toEqual(expect.objectContaining({ appid: expect.any(Number), title: expect.any(String) }));
  });

  it("maps a fortnite item with skins, v-bucks and named outfits", () => {
    const raw = fortnite[0];
    const listing = mapItem("fortnite", parse(raw), cfg);
    expect(listing?.attrs).toMatchObject({
      kind: "fortnite",
      skins: raw.epicgames_fortnite_skin_count,
      vbucks: raw.epicgames_fortnite_balance,
    });
    const outfits = listing?.attrs.kind === "fortnite" ? listing.attrs.topSkins : [];
    expect(outfits[0]).toEqual(expect.objectContaining({ id: expect.any(String), title: expect.any(String) }));
  });

  it("prefers the english title", () => {
    const raw = { ...valorant[0], title: "Русский", title_en: "English title" };
    expect(mapItem("valorant", parse(raw), cfg)?.title).toBe("English title");
  });

  it.each(["phishing", "stealer", "brute", "dummy", "retrieve_via_support"])("rejects stolen or unsafe origin %s", (origin) => {
    expect(mapItem("valorant", parse({ ...valorant[0], item_origin: origin }), cfg)).toBeNull();
  });

  it("rejects items not priced in BRL", () => {
    expect(mapItem("steam", parse({ ...steam[0], price_currency: "usd" }), cfg)).toBeNull();
  });

  it("rejects items whose final price exceeds the max", () => {
    expect(mapItem("steam", parse({ ...steam[0], price: 999 }), { ...cfg, maxPriceCents: 50000 })).toBeNull();
  });

  it("rejects items that are no longer active", () => {
    expect(mapItem("fortnite", parse({ ...fortnite[0], item_state: "closed" }), cfg)).toBeNull();
  });
});
