export const SITE_NAME = "Inject";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://injectproject.com").replace(/\/$/, "");

export const COMPANY = {
  legalName: "INJECT PRO LTDA",
  cnpj: "62.823.544/0001-00",
  phone: "+55-11-98606-3429",
  phoneDisplay: "(11) 98606-3429",
  whatsapp: "https://wa.me/5511986063429",
} as const;

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}

/** JSON for a ld+json script; `<` is escaped so the data can never close the tag. */
export function jsonLdScript(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Inject: contas de Valorant, Steam e Fortnite e Valorant Points no PIX" };

/** A page's full Open Graph block. A page's openGraph replaces the layout's, so the shared fields are repeated here. */
export function pageOpenGraph(page: { title: string; description: string; path: string }) {
  return { siteName: SITE_NAME, locale: "pt_BR", type: "website" as const, images: [SHARE_IMAGE], ...page, url: page.path };
}
