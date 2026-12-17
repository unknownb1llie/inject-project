import { jsonLdScript } from "@/lib/seo";

/** Structured data for search engines, rendered as a ld+json script. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />;
}
