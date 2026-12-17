import Image from "next/image";
import type { ReactNode } from "react";
import { listingMedia } from "@/components/catalog/listing-media";
import { formatCount } from "@/lib/format";
import { cachedAgentIndex, cachedBuddyIndex, cachedSkinIndex } from "@/server/catalog/cached";
import type { ValorantAttrs } from "@/server/lzt/mappers";

const SKIN_LIMIT = 48;

function Group({ id, title, count, children }: { id: string; title: string; count: number; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex items-baseline justify-between gap-4 px-1">
        <h3 id={id} className="text-lg font-semibold tracking-[-0.02em]">
          {title}
        </h3>
        <span className="text-sm text-mute tabular-nums">{formatCount(count)}</span>
      </div>
      {children}
    </section>
  );
}

function pick<T>(ids: string[] | undefined, index: Record<string, T>): T[] {
  return (ids ?? []).flatMap((id) => (index[id] ? [index[id]] : []));
}

export async function ValorantShowcase({ attrs }: { attrs: ValorantAttrs }) {
  const [skinIndex, agentIndex, buddyIndex] = await Promise.all([cachedSkinIndex(), cachedAgentIndex(), cachedBuddyIndex()]);
  const agents = pick(attrs.agentIds, agentIndex).toSorted((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const buddies = pick(attrs.buddyIds, buddyIndex);
  const skins = listingMedia(attrs, skinIndex, SKIN_LIMIT);

  if (agents.length === 0 && buddies.length === 0 && skins.length === 0) {
    return <p className="px-1 text-mute">O vendedor não listou os itens dessa conta.</p>;
  }

  return (
    <div className="space-y-9">
      {agents.length > 0 && (
        <Group id="agentes" title="Agentes" count={agents.length}>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {agents.map((agent) => (
              <li key={agent.name}>
                <div
                  className="relative aspect-square overflow-hidden rounded-2xl shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]"
                  style={{ background: `radial-gradient(120% 120% at 50% 0%, ${agent.color ?? "#2a2a2a"}, #161616 75%)` }}
                >
                  <Image src={agent.icon} alt="" fill sizes="(min-width: 640px) 120px, 22vw" className="object-cover" />
                </div>
                <p className="mt-1.5 truncate px-0.5 text-sm font-medium">{agent.name}</p>
                {agent.role && <p className="truncate px-0.5 text-xs text-mute">{agent.role}</p>}
              </li>
            ))}
          </ul>
        </Group>
      )}

      {skins.length > 0 && (
        <Group id="skins" title="Skins de arma" count={Math.max(attrs.skins, skins.length)}>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {skins.map((m, i) => (
              <li key={`${m.src}-${i}`} className="card-inner overflow-hidden p-2">
                <div className="relative h-20">
                  <Image src={m.src} alt="" fill sizes="200px" className="object-contain p-1" />
                </div>
                <p className="mt-2 truncate px-1 text-xs text-bone/85">{m.alt}</p>
              </li>
            ))}
          </ul>
          {attrs.skins > skins.length && <p className="mt-3 px-1 text-sm text-mute">E mais {formatCount(attrs.skins - skins.length)} skins na conta.</p>}
        </Group>
      )}

      {buddies.length > 0 && (
        <Group id="chaveiros" title="Chaveiros" count={buddies.length}>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
            {buddies.map((buddy, i) => (
              <li key={`${buddy.icon}-${i}`} className="card-inner p-2" title={buddy.name}>
                <div className="relative aspect-square">
                  <Image src={buddy.icon} alt={buddy.name} fill sizes="96px" className="object-contain p-1.5" />
                </div>
              </li>
            ))}
          </ul>
        </Group>
      )}
    </div>
  );
}

/** Full-body art of one of the account's agents, for the page header. */
export async function featuredAgentPortrait(attrs: ValorantAttrs): Promise<{ src: string; name: string } | null> {
  const index = await cachedAgentIndex();
  const agent = pick(attrs.agentIds, index).find((a) => a.portrait);
  return agent?.portrait ? { src: agent.portrait, name: agent.name } : null;
}
