import type { MetadataRoute } from "next";
import { GAMES } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo";

// Single accounts sell within hours, so only the lasting pages are listed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "hourly", priority: 1 },
    ...GAMES.map((game) => ({ url: absoluteUrl(`/${game}`), changeFrequency: "hourly" as const, priority: 0.9 })),
    { url: absoluteUrl("/valorant/gift-card"), changeFrequency: "weekly", priority: 0.8 },
  ];
}
