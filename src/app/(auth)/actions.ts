"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNext } from "@/lib/safe-next";
import { auth } from "@/server/auth";

export type AuthFormState = { error: string | null; fields?: { name?: string; email?: string } };

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Informe um nome com pelo menos 2 letras.").max(60, "Nome muito longo."),
  email: z.email("E-mail inválido.").trim().toLowerCase(),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(128, "Senha muito longa."),
});

const signInSchema = z.object({
  email: z.email("E-mail inválido.").trim().toLowerCase(),
  password: z.string().min(1, "Informe a senha."),
});

function authErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof APIError)) return fallback;
  const code = typeof error.body?.code === "string" ? error.body.code : "";
  if (code.includes("USER_ALREADY_EXISTS")) return "Já existe uma conta com esse e-mail.";
  if (code.includes("INVALID_EMAIL_OR_PASSWORD")) return "E-mail ou senha incorretos.";
  if (code.includes("PASSWORD_TOO_SHORT")) return "A senha precisa ter pelo menos 8 caracteres.";
  if (error.status === "TOO_MANY_REQUESTS") return "Muitas tentativas. Espere um minuto.";
  return fallback;
}

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  const fields = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", fields };
  try {
    await auth().api.signUpEmail({ body: parsed.data, headers: await headers() });
  } catch (error) {
    if (!(error instanceof APIError)) console.error("[auth] sign-up failed", { error });
    return { error: authErrorMessage(error, "Não foi possível criar a conta agora."), fields };
  }
  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  const fields = { email: String(formData.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", fields };
  try {
    await auth().api.signInEmail({ body: parsed.data, headers: await headers() });
  } catch (error) {
    if (!(error instanceof APIError)) console.error("[auth] sign-in failed", { error });
    return { error: authErrorMessage(error, "Não foi possível entrar agora."), fields };
  }
  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function signOutAction(): Promise<void> {
  await auth().api.signOut({ headers: await headers() });
  redirect("/");
}
