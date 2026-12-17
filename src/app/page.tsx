import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListingGridSkeleton } from "@/components/catalog/ListingCard";
import { GamePortals, GamePortalsSkeleton } from "@/components/home/GamePortals";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { LatestDrops } from "@/components/home/LatestDrops";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <>
      <Hero />

      <section aria-labelledby="jogos" className="mx-auto max-w-[1320px] px-3 pt-24 sm:px-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 px-2">
          <h2 id="jogos" className="text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.02]">
            Escolha seu jogo
          </h2>
          <p className="max-w-sm text-mute">Estoque puxado direto do mercado e revisado a cada 5 minutos.</p>
        </div>
        <Suspense fallback={<GamePortalsSkeleton />}>
          <GamePortals />
        </Suspense>
      </section>

      <HowItWorks />

      <section aria-labelledby="chegaram" className="mx-auto max-w-[1320px] px-3 pt-28 sm:px-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 px-2">
          <h2 id="chegaram" className="text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.02]">
            Chegaram agora
          </h2>
          <Link href="/valorant" className={buttonClass("secondary", "md")}>
            Ver todas as contas
          </Link>
        </div>
        <Suspense fallback={<ListingGridSkeleton />}>
          <LatestDrops />
        </Suspense>
      </section>

      <section className="mx-auto max-w-[1320px] px-3 pt-28 sm:px-4">
        <div className="card stage relative overflow-hidden px-6 py-16 text-center sm:py-20">
          <h2 className="mx-auto max-w-2xl text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1]">Sua próxima conta já está no estoque.</h2>
          <p className="mx-auto mt-4 max-w-md text-lg text-white/75">Crie sua conta em 20 segundos e compre com PIX.</p>
          <Link href="/criar-conta" className={buttonClass("light", "lg", "group mt-8")}>
            Criar conta
            <ArrowChip tone="pink" />
          </Link>
        </div>
      </section>
    </>
  );
}
