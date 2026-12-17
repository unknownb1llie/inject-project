import { z } from "zod";

export type Guest = { name: string; email: string };
export type GuestResult = { ok: true; guest: Guest } | { ok: false; field: "name" | "email"; error: string };

const nameSchema = z
  .string()
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(5).max(120).regex(/^\S+( \S+)+$/));
const emailSchema = z
  .string()
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.email().max(200));

/** Validates the name and email a buyer types to check out without an account. */
export function parseGuest(input: { name: unknown; email: unknown }): GuestResult {
  const name = nameSchema.safeParse(typeof input.name === "string" ? input.name : "");
  if (!name.success) return { ok: false, field: "name", error: "Digite nome e sobrenome." };
  const email = emailSchema.safeParse(typeof input.email === "string" ? input.email : "");
  if (!email.success) return { ok: false, field: "email", error: "Digite um email válido." };
  return { ok: true, guest: { name: name.data, email: email.data } };
}
