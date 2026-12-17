import type { SkinInfo } from "@/server/catalog/valorant-skins";
import type { ListingAttrs } from "@/server/lzt/mappers";

export type MediaItem = { src: string; alt: string };

/** Real item art for an account: weapon skins, outfits or game covers. */
export function listingMedia(attrs: ListingAttrs, skinIndex: Record<string, SkinInfo>, limit: number): MediaItem[] {
  const items: MediaItem[] = [];
  switch (attrs.kind) {
    case "valorant":
      for (const id of attrs.skinIds) {
        const skin = skinIndex[id];
        if (skin?.icon) items.push({ src: skin.icon, alt: skin.name });
      }
      break;
    case "fortnite":
      for (const s of attrs.topSkins) items.push({ src: `https://fortnite-api.com/images/cosmetics/br/${encodeURIComponent(s.id)}/smallicon.png`, alt: s.title });
      break;
    case "steam":
      for (const g of attrs.topGames) if (g.img) items.push({ src: g.img, alt: g.title });
      break;
  }
  return items.slice(0, limit);
}
