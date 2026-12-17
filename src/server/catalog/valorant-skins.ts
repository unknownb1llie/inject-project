import { z } from "zod";

export type SkinInfo = { name: string; icon: string | null };

const payloadSchema = z.looseObject({
  data: z.array(
    z.looseObject({
      uuid: z.string(),
      displayName: z.string(),
      displayIcon: z.string().nullish(),
      levels: z.array(z.looseObject({ displayIcon: z.string().nullish() })).default([]),
    }),
  ),
});

/** Indexes the valorant-api.com skins payload by skin uuid (the ids LZT sends). */
export function buildSkinIndex(payload: unknown): Map<string, SkinInfo> {
  const index = new Map<string, SkinInfo>();
  for (const skin of payloadSchema.parse(payload).data) {
    const icon = skin.displayIcon ?? skin.levels.find((l) => l.displayIcon)?.displayIcon ?? null;
    index.set(skin.uuid, { name: skin.displayName, icon });
  }
  return index;
}

const SKINS_URL = "https://valorant-api.com/v1/weapons/skins?language=pt-BR";

/** Downloads and indexes the skin catalog. Throws on any failure so callers never cache a broken result. */
export async function fetchSkinIndex(doFetch: typeof fetch = fetch): Promise<Record<string, SkinInfo>> {
  const res = await doFetch(SKINS_URL, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`valorant-api HTTP ${res.status}`);
  return Object.fromEntries(buildSkinIndex(await res.json()));
}
