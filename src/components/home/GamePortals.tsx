import Image from "next/image";
import { connection } from "next/server";
import Link from "next/link";
import { listingMedia } from "@/components/catalog/listing-media";
import { formatBRL, formatCount, GAME_NAME, GAMES, type GameSlug } from "@/lib/format";
import { cachedGameStats, cachedListings, cachedSkinIndex } from "@/server/catalog/cached";

const BLURB: Record<GameSlug, string> = {
  valorant: "Ranqueadas, facas e agentes liberados.",
  steam: "Bibliotecas grandes e CS2 com Premier.",
  fortnite: "Skins raras e V-Bucks em saldo.",
};

export async function GamePortals() {
  // Catalog data is request-time: it changes every few minutes and the build has no database.
  await connection();
  const [stats, skinIndex, ...pages] = await Promise.all([
    cachedGameStats(),
    cachedSkinIndex(),
    ...GAMES.map((g) => cachedListings(g, { sort: "recent" })),
  ]);

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {GAMES.map((game, i) => {
        const art = pages[i].items.flatMap((l) => listingMedia(l.attrs, skinIndex, 2)).slice(0, game === "steam" ? 4 : 6);
        const s = stats[game];
        return (
          <Link key={game} href={`/${game}`} className="group card relative flex flex-col p-2 transition-transform duration-300 ease-snap hover:-translate-y-1">
            <div className="stage relative h-60 overflow-hidden">
              {game === "steam" ? (
                <div className="absolute inset-0 grid -rotate-6 scale-125 grid-cols-2 gap-2 p-4">
                  {art.map((m, k) => (
                    <div key={`${m.src}-${k}`} className="relative overflow-hidden rounded-xl">
                      <Image src={m.src} alt="" fill sizes="200px" className="object-cover" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`absolute inset-0 grid gap-2 p-4 ${game === "valorant" ? "grid-cols-2 content-center" : "grid-cols-3 content-center"}`}>
                  {art.map((m, k) => (
                    <div key={`${m.src}-${k}`} className={`relative ${game === "valorant" ? "h-16" : "aspect-square overflow-hidden rounded-xl bg-black/20"}`} style={game === "valorant" ? { transform: `rotate(${k % 2 ? 5 : -7}deg)` } : undefined}>
                      <Image src={m.src} alt="" fill sizes="160px" className={game === "valorant" ? "object-contain drop-shadow-[0_8px_12px_rgb(0_0_0/0.5)]" : "object-cover object-top"} />
                    </div>
                  ))}
                </div>
              )}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            </div>
            <div className="flex items-end justify-between gap-4 p-4">
              <div>
                <h3 className="text-2xl font-semibold">{GAME_NAME[game]}</h3>
                <p className="mt-1 text-mute">{BLURB[game]}</p>
                <p className="mt-3 text-sm text-mute">
                  {s.count === 0 ? (
                    "Estoque atualizando"
                  ) : (
                    <>
                      <span className="font-medium text-bone tabular-nums">{formatCount(s.count)}</span> contas, a partir de{" "}
                      <span className="font-medium text-bone tabular-nums">{s.fromCents === null ? "—" : formatBRL(s.fromCents)}</span>
                    </>
                  )}
                </p>
              </div>
              <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[0.06] transition-colors group-hover:bg-pink group-hover:text-white">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8h9m0 0L8 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function GamePortalsSkeleton() {
  return (
    <div className="grid gap-3 md:grid-cols-3" aria-busy="true" aria-label="Carregando jogos">
      {GAMES.map((g) => (
        <div key={g} className="card p-2">
          <div className="h-60 animate-pulse rounded-[var(--radius-inner)] bg-card-2" />
          <div className="h-28" />
        </div>
      ))}
    </div>
  );
}
