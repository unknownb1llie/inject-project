import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TrackViewContent } from "@/components/analytics/TrackViewContent";
import { listingBadge, listingFacts } from "@/components/catalog/listing-facts";
import { listingMedia } from "@/components/catalog/listing-media";
import { buttonClass } from "@/components/ui/button";
import { formatBRL, formatCount, GAME_NAME } from "@/lib/format";
import { getSessionUser } from "@/server/auth";
import { getListing, type Listing } from "@/server/catalog/queries";
import { db } from "@/server/db/client";
import { BuyButton } from "./BuyButton";
import { featuredAgentPortrait, ValorantShowcase } from "./ValorantShowcase";

// Accounts sell within hours: keep them out of the index and let crawlers follow through to the catalogs.
export const metadata: Metadata = { title: "Conta à venda", robots: { index: false, follow: true } };

type Props = { params: Promise<{ id: string }> };

const ORIGIN: Record<string, string> = {
  personal: "Conta pessoal",
  autoreg: "Criada pelo vendedor",
  self_registration: "Criada pelo vendedor",
  resale: "Revenda",
};

const SHOWCASE_LIMIT = 48;

async function Showcase({ listing }: { listing: Listing }) {
  const attrs = listing.attrs;
  if (attrs.kind === "steam") {
    return (
      <ul className="grid gap-2 sm:grid-cols-2">
        {attrs.topGames.map((g) => (
          <li key={g.appid} className="card-inner flex items-center gap-3 p-2">
            <div className="relative aspect-[460/215] w-28 shrink-0 overflow-hidden rounded-xl bg-black/30">
              {g.img && <Image src={g.img} alt="" fill sizes="112px" className="object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{g.title}</p>
              <p className="text-xs text-mute tabular-nums">{formatCount(Math.round(g.hours))} h jogadas</p>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (attrs.kind === "valorant") return <ValorantShowcase attrs={attrs} />;

  const media = listingMedia(attrs, {}, SHOWCASE_LIMIT);
  if (media.length === 0) return <p className="text-mute">O vendedor não listou os itens dessa conta.</p>;
  return (
    <>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {media.map((m, i) => (
          <li key={`${m.src}-${i}`} className="card-inner overflow-hidden p-2">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-black/25">
              <Image src={m.src} alt="" fill sizes="200px" className="object-cover object-top" />
            </div>
            <p className="mt-2 truncate px-1 text-xs text-bone/85">{m.alt}</p>
          </li>
        ))}
      </ul>
      {attrs.skins > media.length && <p className="mt-4 text-sm text-mute">E mais {formatCount(attrs.skins - media.length)} skins na conta.</p>}
    </>
  );
}

async function ListingDetail({ params }: Props) {
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isSafeInteger(itemId) || itemId <= 0) notFound();
  const [listing, user] = await Promise.all([getListing(db(), itemId), getSessionUser()]);
  if (!listing) notFound();

  const facts = listingFacts(listing.attrs);
  const portrait = listing.attrs.kind === "valorant" ? await featuredAgentPortrait(listing.attrs) : null;
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_400px] lg:items-start">
      <TrackViewContent contentId={String(listing.itemId)} priceCents={listing.priceCents} />
      <section aria-labelledby="itens" className="card p-2">
        <div className={`stage relative overflow-hidden px-5 pb-6 pt-5 sm:px-6 ${portrait ? "sm:min-h-[220px]" : ""}`}>
          {portrait && (
            <Image
              src={portrait.src}
              alt=""
              width={560}
              height={560}
              priority
              className="pointer-events-none absolute -right-28 -top-12 hidden h-[480px] w-auto object-contain opacity-95 [mask-image:linear-gradient(to_left,black_45%,transparent)] sm:block"
            />
          )}
          <div className="relative flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">{GAME_NAME[listing.game]}</span>
            <span className="rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-pink-soft backdrop-blur-md">{listingBadge(listing.attrs)}</span>
          </div>
          <h1 className={`relative mt-4 max-w-2xl ${portrait ? "sm:max-w-[62%]" : ""} text-[clamp(1.6rem,3vw,2.4rem)] font-semibold leading-[1.1] [overflow-wrap:anywhere]`}>{listing.title}</h1>
        </div>
        <div className="p-3 pt-5 sm:p-4">
          <h2 id="itens" className="mb-4 text-lg font-semibold">
            {listing.game === "steam" ? "Jogos com mais horas" : "O que vem na conta"}
          </h2>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius-inner)] bg-card-2" />}>
            <Showcase listing={listing} />
          </Suspense>
        </div>
      </section>

      <aside className="card space-y-5 p-5 lg:sticky lg:top-24">
        <dl className="grid grid-cols-2 gap-2">
          {facts.map((f) => (
            <div key={f.label} className="card-inner px-4 py-3">
              <dt className="text-xs text-mute">{f.label}</dt>
              <dd className="mt-0.5 truncate text-lg font-semibold tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="text-sm text-mute">Preço no PIX</p>
          <p className="text-4xl font-semibold tracking-[-0.04em] tabular-nums">{formatBRL(listing.priceCents)}</p>
        </div>
        {listing.purchasable ? (
          <BuyButton listingId={listing.itemId} signedIn={user !== null} />
        ) : (
          <div className="card-inner space-y-3 p-4">
            <p className="font-medium">{listing.available ? "Alguém está pagando por essa conta agora." : "Essa conta já foi vendida."}</p>
            <Link href={`/${listing.game}`} className={buttonClass("secondary", "md", "w-full")}>
              Ver outras de {GAME_NAME[listing.game]}
            </Link>
          </div>
        )}
        <ul className="space-y-2.5 border-t border-white/[0.06] pt-5 text-sm text-mute">
          <li>Conferimos disponibilidade e preço antes de gerar o PIX.</li>
          <li>Login e senha aparecem em Meus pedidos assim que o pagamento cai.</li>
          <li>Se a conta sair do mercado no caminho, o PIX volta automaticamente.</li>
          <li>
            {ORIGIN[listing.origin] ?? "Origem verificada"}
            {listing.guaranteeHours > 0 && ` · garantia de ${listing.guaranteeHours} h do mercado`}
          </li>
        </ul>
      </aside>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_400px]" aria-busy="true" aria-label="Carregando conta">
      <div className="card h-[560px] animate-pulse" />
      <div className="card h-[460px] animate-pulse" />
    </div>
  );
}

export default function ListingPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-6 sm:px-4">
      <Suspense fallback={<DetailSkeleton />}>
        <ListingDetail params={params} />
      </Suspense>
    </div>
  );
}
