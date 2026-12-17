import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ValorantTabs } from "@/components/catalog/ValorantTabs";
import { getSessionUser } from "@/server/auth";
import { GIFT_CARDS } from "@/server/giftcards";
import { GiftCardForm } from "./GiftCardForm";

type Props = { params: Promise<{ game: string }> };

export const metadata: Metadata = {
  title: "Valorant Points",
  description: "Valorant Points no PIX, enviados para a sua conta Riot.",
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
