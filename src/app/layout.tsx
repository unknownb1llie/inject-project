import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Suspense } from "react";
import { RecentSales } from "@/components/site/RecentSales";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Inject — contas de Valorant, Steam e Fortnite", template: "%s · Inject" },
  description: "Contas de Valorant, Steam e Fortnite com entrega automática. Pague no PIX e receba login e senha no seu painel.",
  openGraph: { siteName: "Inject", locale: "pt_BR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#131313" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={geist.variable}>
      <body className="min-h-dvh overflow-x-clip antialiased">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-pink focus:px-4 focus:py-2 focus:text-white">
          Pular para o conteúdo
        </a>
        <SiteHeader />
        <main id="conteudo" className="pt-[124px] md:pt-20">
          {children}
        </main>
        <SiteFooter />
        <Suspense>
          <RecentSales />
        </Suspense>
      </body>
    </html>
  );
}
