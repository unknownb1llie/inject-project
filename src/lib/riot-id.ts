import { z } from "zod";

export type RiotIdResult = { ok: true; riotId: string } | { ok: false; field: "riotName" | "riotTag"; error: string };

// Riot rules: game name 3–16 characters (letters of any language, digits, spaces), tagline 3–5 letters or digits.
const nameSchema = z
  .string()
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(z.string().regex(/^[\p{L}\p{N} ]{3,16}$/u));
const tagSchema = z
  .string()
  .transform((v) => v.trim().replace(/^#/, ""))
  .pipe(z.string().regex(/^[\p{L}\p{N}]{3,5}$/u));

/** Validates the Riot ID that receives a direct VP top-up, as "Name#TAG". */
export function parseRiotId(input: { name: unknown; tag: unknown }): RiotIdResult {
  const name = nameSchema.safeParse(typeof input.name === "string" ? input.name : "");
  if (!name.success) return { ok: false, field: "riotName", error: "O nome de jogo tem de 3 a 16 caracteres." };
  const tag = tagSchema.safeParse(typeof input.tag === "string" ? input.tag : "");
  if (!tag.success) return { ok: false, field: "riotTag", error: "A tagline tem de 3 a 5 letras ou números." };
  return { ok: true, riotId: `${name.data}#${tag.data}` };
}
