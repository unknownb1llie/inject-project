import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ValorantTabs } from "@/components/catalog/ValorantTabs";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, pageOpenGraph } from "@/lib/seo";
import { getSessionUser } from "@/server/auth";
import { GIFT_CARDS } from "@/server/giftcards";
import { GiftCardForm } from "./GiftCardForm";

type Props = { params: Promise<{ game: string }> };

const PATH = "/valorant/gift-card";
const TITLE = "Comprar Valorant Points (VP) no PIX";
const DESCRIPTION = "Compre VP de Valorant no PIX: pacotes de 475 a 11.000 Valorant Points enviados para a sua conta Riot do Brasil.";
const VP_IMAGE = "https://media.valorant-api.com/currencies/85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741/largeicon.png";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: pageOpenGraph({ title: TITLE, description: DESCRIPTION, path: PATH }),
};

const prices = GIFT_CARDS.map((card) => card.priceCents);
const PRODUCT = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Valorant Points (VP)",
  description: DESCRIPTION,
  image: VP_IMAGE,
  url: absoluteUrl(PATH),
  brand: { "@type": "Brand", name: "Riot Games" },
  offers: {
    "@type": "AggregateOffer",
    priceCurrency: "BRL",
    lowPrice: (Math.min(...prices) / 100).toFixed(2),
    highPrice: (Math.max(...prices) / 100).toFixed(2),
    offerCount: GIFT_CARDS.length,
    availability: "https://schema.org/InStock",
    seller: { "@id": absoluteUrl("/#organization") },
  },
};

export function generateStaticParams() {
  return [{ game: "valorant" }];
}

async function Purchase({ params }: Props) {
  if ((await params).game !== "valorant") notFound();
  const user = await getSessionUser();
  return <GiftCardForm cards={GIFT_CARDS} signedIn={user !== null} />;
}

export default function GiftCardPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-10 sm:px-4">
      <JsonLd data={PRODUCT} />
      <header className="mb-6 px-2">
        <h1 className="text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.95]">Valorant Points</h1>
        <p className="mt-3 max-w-xl text-lg text-mute">Pague no PIX e receba os VP na sua conta Riot.</p>
      </header>
      <div className="px-2">
        <ValorantTabs active="gift-card" />
      </div>
      <Suspense fallback={<div className="card h-[520px] animate-pulse" aria-busy="true" aria-label="Carregando valores" />}>
        <Purchase params={params} />
      </Suspense>
    </div>
  );
}
