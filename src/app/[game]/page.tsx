import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ListingCard, ListingGridSkeleton } from "@/components/catalog/ListingCard";
import { ValorantTabs } from "@/components/catalog/ValorantTabs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buttonClass } from "@/components/ui/button";
import { filterHref, parseListingFilters, type SearchParams } from "@/lib/catalog-filters";
import { absoluteUrl, pageOpenGraph } from "@/lib/seo";
import { formatBRL, formatCount, GAME_NAME, GAMES, parseGame, type GameSlug } from "@/lib/format";
import { cachedAgentIndex, cachedGameStats, cachedListings, cachedRegions, cachedSkinIndex } from "@/server/catalog/cached";

type Props = { params: Promise<{ game: string }>; searchParams: Promise<SearchParams> };

const INTRO: Record<GameSlug, string> = {
  valorant: "Contas ranqueadas, com facas e agentes liberados. Filtre por região e quantidade de skins.",
  steam: "Bibliotecas com dezenas de jogos, CS2 com Premier e contas com horas registradas.",
  fortnite: "Skins raras de temporadas antigas, V-Bucks em saldo e passes completos.",
};

export function generateStaticParams() {
  return GAMES.map((game) => ({ game }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = parseGame((await params).game);
  if (!game) return {};
  const { title, description } = SEO[game];
  // Filters live in the query string: every filtered view points back to the plain catalog.
  const path = `/${game}`;
  return { title, description, alternates: { canonical: path }, openGraph: pageOpenGraph({ title, description, path }) };
}

const SEO: Record<GameSlug, { title: string; description: string }> = {
  valorant: {
    title: "Comprar conta de Valorant com skins e facas",
    description: "Contas de Valorant com skins, facas e agentes liberados. Filtre por região e rank, pague no PIX e receba o login na hora.",
  },
  steam: {
    title: "Comprar conta Steam com jogos e CS2 Prime",
    description: "Contas Steam com bibliotecas de jogos, CS2 com Premier e horas registradas. Pague no PIX e receba o login na hora.",
  },
  fortnite: {
    title: "Comprar conta de Fortnite com skins raras",
    description: "Contas de Fortnite com skins raras de temporadas antigas, V-Bucks e passes. Pague no PIX e receba o login na hora.",
  },
};

function breadcrumbs(game: GameSlug) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inject", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: `Contas de ${GAME_NAME[game]}`, item: absoluteUrl(`/${game}`) },
    ],
  };
}

async function StockLine({ game }: { game: GameSlug }) {
  // Catalog data is request-time: it changes every few minutes and the build has no database.
  await connection();
  const stats = (await cachedGameStats())[game];
  if (stats.count === 0) return <p className="text-mute">Estoque atualizando.</p>;
  return (
    <p className="text-mute">
      <span className="font-medium text-bone tabular-nums">{formatCount(stats.count)}</span> contas disponíveis, a partir de{" "}
      <span className="font-medium text-bone tabular-nums">{stats.fromCents === null ? "—" : formatBRL(stats.fromCents)}</span>
    </p>
  );
}

async function gameFrom(params: Props["params"]): Promise<GameSlug> {
  const game = parseGame((await params).game);
  if (!game) notFound();
  return game;
}

async function GameHeader({ params }: Pick<Props, "params">) {
  const game = await gameFrom(params);
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-2">
      <JsonLd data={breadcrumbs(game)} />
      <div>
        <h1 className="text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.95]">Contas de {GAME_NAME[game]}</h1>
        <p className="mt-3 max-w-xl text-lg text-mute">{INTRO[game]}</p>
      </div>
      <StockLine game={game} />
      {game === "valorant" && (
        <div className="w-full">
          <ValorantTabs active="contas" />
        </div>
      )}
    </header>
  );
}

async function Results({ params: routeParams, searchParams }: Props) {
  const [game, params] = await Promise.all([gameFrom(routeParams), searchParams]);
  const filters = parseListingFilters(game, params);
  const [result, regions, skinIndex, agentIndex] = await Promise.all([
    cachedListings(game, filters),
    game === "valorant" ? cachedRegions(game) : Promise.resolve([]),
    game === "valorant" ? cachedSkinIndex() : Promise.resolve({}),
    game === "valorant" ? cachedAgentIndex() : Promise.resolve({}),
  ]);
  const path = `/${game}`;

  return (
    <div className="grid gap-3 lg:grid-cols-[300px_1fr] lg:items-start">
      <aside className="lg:sticky lg:top-24">
        <FilterBar game={game} params={params} regions={regions} />
      </aside>
      <div>
        {result.items.length === 0 ? (
          <div className="card grid place-items-center gap-4 px-6 py-20 text-center">
            <p className="text-xl font-semibold">Nenhuma conta com esses filtros.</p>
            <p className="max-w-sm text-mute">Afrouxe o preço ou a quantidade mínima. O estoque muda a cada 5 minutos.</p>
            <Link href={path} className={buttonClass("secondary", "md")}>
              Ver todas de {GAME_NAME[game]}
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-3 px-2 text-sm text-mute">
              {formatCount(result.total)} {result.total === 1 ? "conta encontrada" : "contas encontradas"}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((listing) => (
                <ListingCard key={listing.itemId} listing={listing} skinIndex={skinIndex} agentIndex={agentIndex} />
              ))}
            </div>
            {result.pages > 1 && (
              <nav aria-label="Páginas" className="mt-8 flex items-center justify-center gap-2">
                {result.page > 1 && (
                  <Link href={filterHref(path, params, { page: String(result.page - 1) })} className={buttonClass("secondary", "md")}>
                    Anterior
                  </Link>
                )}
                <span className="px-3 text-sm text-mute tabular-nums">
                  Página {result.page} de {result.pages}
                </span>
                {result.page < result.pages && (
                  <Link href={filterHref(path, params, { page: String(result.page + 1) })} className={buttonClass("secondary", "md")}>
                    Próxima
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
      <div className="card h-72 animate-pulse" />
      <ListingGridSkeleton count={6} />
    </div>
  );
}

export default function CatalogPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-10 sm:px-4">
      <Suspense fallback={<div className="mb-8 h-36 animate-pulse rounded-[var(--radius-card)] bg-card" />}>
        <GameHeader params={params} />
      </Suspense>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
