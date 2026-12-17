import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Payment, orders and auth endpoints are per-buyer: nothing there for search.
      disallow: ["/api/", "/checkout/", "/painel"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
