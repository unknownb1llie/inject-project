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
