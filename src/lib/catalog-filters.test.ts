import { describe, expect, it } from "vitest";
import { filterHref, parseListingFilters } from "./catalog-filters";

describe("parseListingFilters", () => {
  it("defaults to most recent, page 1", () => {
    expect(parseListingFilters("valorant", {})).toEqual({ sort: "recent", page: 1 });
  });

  it("reads price in reais as cents and game-specific minimums", () => {
    expect(parseListingFilters("fortnite", { sort: "price_asc", max: "200", skins: "50", vbucks: "1000", page: "3" })).toEqual({
      sort: "price_asc",
      page: 3,
      maxPriceCents: 20000,
      minSkins: 50,
      minVbucks: 1000,
    });
  });

  it("ignores filters that do not apply to the game", () => {
    expect(parseListingFilters("steam", { skins: "50", region: "EU", games: "25" })).toEqual({ sort: "recent", page: 1, minGames: 25 });
  });

  it("drops malformed values instead of failing", () => {
    expect(parseListingFilters("valorant", { sort: "hack", max: "-5", skins: "abc", page: "0", region: "x".repeat(40) })).toEqual({ sort: "recent", page: 1 });
  });

  it("takes the first value of repeated params", () => {
    expect(parseListingFilters("valorant", { region: ["EU", "NA"] })).toEqual({ sort: "recent", page: 1, region: "EU" });
  });
});

describe("filterHref", () => {
  it("sets one param, drops the page and keeps the rest", () => {
    expect(filterHref("/valorant", { region: "EU", page: "2" }, { sort: "price_asc" })).toBe("/valorant?region=EU&sort=price_asc");
  });

  it("removes a param set to null", () => {
    expect(filterHref("/valorant", { region: "EU", sort: "price_asc" }, { region: null })).toBe("/valorant?sort=price_asc");
  });

  it("keeps the page when it is the param being set", () => {
    expect(filterHref("/steam", { games: "10" }, { page: "2" })).toBe("/steam?games=10&page=2");
  });
});
