import { z } from "zod";

export type AgentInfo = { name: string; role: string | null; icon: string; portrait: string | null; color: string | null };
export type BuddyInfo = { name: string; icon: string };

const agentsSchema = z.looseObject({
  data: z.array(
    z.looseObject({
      uuid: z.string(),
      displayName: z.string(),
      displayIcon: z.string().nullish(),
      fullPortrait: z.string().nullish(),
      role: z.looseObject({ displayName: z.string() }).nullish(),
      backgroundGradientColors: z.array(z.string()).nullish(),
    }),
  ),
});

const buddiesSchema = z.looseObject({
  data: z.array(z.looseObject({ uuid: z.string(), displayName: z.string(), displayIcon: z.string().nullish() })),
});

/** valorant-api.com colors are RRGGBBAA; CSS wants #RRGGBB. */
function toHex(color: string | undefined): string | null {
  return color && /^[0-9a-f]{6}/i.test(color) ? `#${color.slice(0, 6).toLowerCase()}` : null;
}

export function buildAgentIndex(payload: unknown): Record<string, AgentInfo> {
  const index: Record<string, AgentInfo> = {};
  for (const a of agentsSchema.parse(payload).data) {
    if (!a.displayIcon) continue;
    index[a.uuid] = {
      name: a.displayName,
      role: a.role?.displayName ?? null,
      icon: a.displayIcon,
      portrait: a.fullPortrait ?? null,
      color: toHex(a.backgroundGradientColors?.[0]),
    };
  }
  return index;
}

export function buildBuddyIndex(payload: unknown): Record<string, BuddyInfo> {
  const index: Record<string, BuddyInfo> = {};
  for (const b of buddiesSchema.parse(payload).data) {
    if (!b.displayIcon) continue;
    index[b.uuid] = { name: b.displayName.replace(/^Chaveiro\s+/i, ""), icon: b.displayIcon };
  }
  return index;
}

const AGENTS_URL = "https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=pt-BR";
const BUDDIES_URL = "https://valorant-api.com/v1/buddies?language=pt-BR";

async function fetchJson(url: string, doFetch: typeof fetch): Promise<unknown> {
  const res = await doFetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`valorant-api HTTP ${res.status}`);
  return res.json();
}

/** Throws on any failure so callers never cache a broken result. */
export async function fetchAgentIndex(doFetch: typeof fetch = fetch): Promise<Record<string, AgentInfo>> {
  return buildAgentIndex(await fetchJson(AGENTS_URL, doFetch));
}

export async function fetchBuddyIndex(doFetch: typeof fetch = fetch): Promise<Record<string, BuddyInfo>> {
  return buildBuddyIndex(await fetchJson(BUDDIES_URL, doFetch));
}
