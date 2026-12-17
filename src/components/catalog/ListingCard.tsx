import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "@/components/ui/ArrowChip";
import { formatBRL, GAME_NAME } from "@/lib/format";
import type { Listing } from "@/server/catalog/queries";
import type { AgentInfo } from "@/server/catalog/valorant-assets";
import type { SkinInfo } from "@/server/catalog/valorant-skins";
import { listingBadge, listingFacts } from "./listing-facts";
import { listingMedia, type MediaItem } from "./listing-media";

function Media({ listing, media }: { listing: Listing; media: MediaItem[] }) {
  if (media.length === 0) {
    return (
      <div className="grid h-full place-items-center">
        <span className="text-4xl font-semibold tracking-[-0.05em] text-white/25">{GAME_NAME[listing.game]}</span>
      </div>
    );
  }
  if (listing.game === "steam") {
    return <Image src={media[0].src} alt={media[0].alt} fill sizes="(min-width: 1024px) 400px, 90vw" className="object-cover transition-transform duration-500 ease-snap group-hover:scale-[1.04]" />;
  }
  if (listing.game === "fortnite") {
    return (
      <div className="grid h-full grid-cols-4 gap-1.5 p-3">
        {media.map((m, i) => (
          <div key={`${m.src}-${i}`} className="relative overflow-hidden rounded-xl bg-black/25">
            <Image src={m.src} alt={m.alt} fill sizes="96px" className="object-cover object-top" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid h-full grid-cols-2 grid-rows-2 place-items-center gap-x-2 px-5 py-3">
      {media.map((m, i) => (
        <div key={`${m.src}-${i}`} className="relative h-full w-full" style={{ transform: `rotate(${i % 2 ? 4 : -6}deg)` }}>
          <Image src={m.src} alt={m.alt} fill sizes="180px" className="object-contain drop-shadow-[0_8px_14px_rgb(0_0_0/0.45)] transition-transform duration-500 ease-snap group-hover:scale-110" />
        </div>
      ))}
    </div>
  );
}

const AGENT_FACES = 5;

function AgentFaces({ ids, index }: { ids: string[]; index: Record<string, AgentInfo> }) {
  const agents = ids.flatMap((id) => (index[id] ? [index[id]] : []));
  if (agents.length === 0) return null;
  const rest = agents.length - AGENT_FACES;
  return (
    <div className="absolute bottom-3 left-3 flex items-center">
      {agents.slice(0, AGENT_FACES).map((agent, i) => (
        <span
          key={agent.name}
          title={agent.name}
          className="relative -ml-2 size-8 overflow-hidden rounded-full shadow-[0_0_0_2px_#1a1a1a] first:ml-0"
          style={{ background: agent.color ?? "#2a2a2a", zIndex: AGENT_FACES - i }}
        >
          <Image src={agent.icon} alt={agent.name} fill sizes="32px" className="object-cover" />
        </span>
      ))}
      {rest > 0 && (
        <span className="-ml-2 grid h-8 min-w-8 place-items-center rounded-full bg-black/70 px-2 text-xs font-medium text-white shadow-[0_0_0_2px_#1a1a1a] backdrop-blur-md">
          +{rest}
        </span>
      )}
    </div>
  );
}

export function ListingCard({
  listing,
  skinIndex = {},
  agentIndex = {},
}: {
  listing: Listing;
  skinIndex?: Record<string, SkinInfo>;
  agentIndex?: Record<string, AgentInfo>;
}) {
  const facts = listingFacts(listing.attrs);
  const media = listingMedia(listing.attrs, skinIndex, 4);
  return (
    <article className="group card relative flex flex-col p-2 transition-[box-shadow,transform] duration-300 ease-snap hover:-translate-y-1 hover:shadow-[inset_0_0_0_1px_rgb(255_10_140/0.45),0_20px_50px_-20px_rgb(255_10_140/0.45)]">
      <div className="stage relative h-40 overflow-hidden">
        <Media listing={listing} media={media} />
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">{GAME_NAME[listing.game]}</span>
        {listing.attrs.kind === "valorant" && <AgentFaces ids={listing.attrs.agentIds ?? []} index={agentIndex} />}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-2 pt-4">
        <span className="w-fit rounded-full bg-pink/12 px-2.5 py-1 text-xs font-medium text-pink-soft">{listingBadge(listing.attrs)}</span>
        <h3 className="mt-3 line-clamp-2 min-h-[2.75rem] text-[15px] font-medium leading-snug tracking-[-0.01em]">
          <Link href={`/conta/${listing.itemId}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none">
            {listing.title}
          </Link>
        </h3>
        <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-white/[0.06] pt-4">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-[11px] text-mute">{f.label}</dt>
              <dd className="mt-0.5 truncate text-sm font-medium tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            <p className="text-xs text-mute">no PIX</p>
            <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">{formatBRL(listing.priceCents)}</p>
          </div>
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white/[0.06] text-bone transition-colors duration-200 group-hover:bg-pink group-hover:text-white">
            <ArrowIcon />
          </span>
        </div>
      </div>
    </article>
  );
}

export function ListingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Carregando contas">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card p-2">
          <div className="h-40 animate-pulse rounded-[var(--radius-inner)] bg-card-2" />
          <div className="space-y-3 p-3">
            <div className="h-5 w-20 animate-pulse rounded-full bg-card-2" />
            <div className="h-10 animate-pulse rounded-lg bg-card-2" />
            <div className="h-8 w-28 animate-pulse rounded-lg bg-card-2" />
          </div>
        </div>
      ))}
    </div>
  );
}
