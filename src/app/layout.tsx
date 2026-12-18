import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Suspense } from "react";
import { MetaPixelNoScript, MetaPixelScript } from "@/components/analytics/MetaPixel";
import { RecentSales } from "@/components/site/RecentSales";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, COMPANY, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });

const DESCRIPTION =
  "Compre contas de Valorant, Steam e Fortnite e Valorant Points no PIX. Contas conferidas antes da venda, login entregue na hora e suporte no WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Inject: contas de Valorant, Steam e Fortnite no PIX", template: "%s · Inject" },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  category: "games",
  openGraph: { siteName: SITE_NAME, locale: "pt_BR", type: "website", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false },
};

const ORGANIZATION = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": absoluteUrl("/#organization"),
      name: SITE_NAME,
      legalName: COMPANY.legalName,
      taxID: COMPANY.cnpj,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/brand/mark.png"),
      contactPoint: { "@type": "ContactPoint", telephone: COMPANY.phone, contactType: "customer support", availableLanguage: "Portuguese", areaServed: "BR" },
    },
    { "@type": "WebSite", "@id": absoluteUrl("/#website"), name: SITE_NAME, url: absoluteUrl("/"), inLanguage: "pt-BR", publisher: { "@id": absoluteUrl("/#organization") } },
  ],
};

export const viewport: Viewport = { themeColor: "#131313" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={geist.variable}>
      <head>
        <MetaPixelScript />
      </head>
      <body className="min-h-dvh overflow-x-clip antialiased">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-pink focus:px-4 focus:py-2 focus:text-white">
          Pular para o conteúdo
        </a>
        <SiteHeader />
        <main id="conteudo" className="pt-[124px] md:pt-20">
          {children}
        </main>
        <SiteFooter />
        <JsonLd data={ORGANIZATION} />
        <MetaPixelNoScript />
        <Suspense>
          <RecentSales />
        </Suspense>
      </body>
    </html>
  );
}
