import { formatCount } from "@/lib/format";
import type { ListingAttrs } from "@/server/lzt/mappers";

export type Fact = { label: string; value: string };

/** The few numbers a buyer compares, per game, in display order. */
export function listingFacts(attrs: ListingAttrs): Fact[] {
  switch (attrs.kind) {
    case "valorant":
      return [
        { label: "Skins", value: formatCount(attrs.skins) },
        { label: "Agentes", value: formatCount(attrs.agents) },
        { label: "Nível", value: formatCount(attrs.level) },
        { label: "Região", value: attrs.region || "—" },
      ];
    case "steam":
      return [
        { label: "Jogos", value: formatCount(attrs.games) },
        { label: "Nível", value: formatCount(attrs.level) },
        { label: "País", value: attrs.country || "—" },
        { label: "Premier", value: attrs.cs2PremierElo ? formatCount(attrs.cs2PremierElo) : "—" },
      ];
    case "fortnite":
      return [
        { label: "Skins", value: formatCount(attrs.skins) },
        { label: "V-Bucks", value: formatCount(attrs.vbucks) },
        { label: "Nível", value: formatCount(attrs.level) },
        { label: "Vitórias", value: formatCount(attrs.wins) },
      ];
  }
}

/** One-line headline badge: rank for Valorant, the standout stat elsewhere. */
export function listingBadge(attrs: ListingAttrs): string {
  switch (attrs.kind) {
    case "valorant":
      return attrs.rankTitle;
    case "steam":
      return attrs.topGames[0]?.title ?? `${formatCount(attrs.games)} jogos`;
    case "fortnite":
      return attrs.topSkins[0]?.title ?? `${formatCount(attrs.skins)} skins`;
  }
}
