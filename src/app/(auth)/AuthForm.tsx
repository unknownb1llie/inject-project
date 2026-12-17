"use client";

import { useActionState } from "react";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";
import type { AuthFormState } from "./actions";

type Mode = "sign-in" | "sign-up";

const inputClass =
  "h-12 w-full rounded-2xl bg-black/25 px-4 text-[15px] text-bone shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] outline-none transition-shadow placeholder:text-mute/60 focus:shadow-[inset_0_0_0_1.5px_var(--color-pink)]";

function submitLabel(signUp: boolean, pending: boolean): string {
  if (signUp) return pending ? "Criando sua conta…" : "Criar conta";
  return pending ? "Entrando…" : "Entrar";
}

export function AuthForm({ mode, next, action }: { mode: Mode; next: string; action: (prev: AuthFormState, data: FormData) => Promise<AuthFormState> }) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const signUp = mode === "sign-up";

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      {signUp && (
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm text-mute">
            Nome
          </label>
          <input id="name" name="name" autoComplete="name" required minLength={2} defaultValue={state.fields?.name} className={inputClass} />
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm text-mute">
          E-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.fields?.email} className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm text-mute">
          Senha
        </label>
        <input id="password" name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} required minLength={signUp ? 8 : 1} className={inputClass} />
        {signUp && <p className="text-xs text-mute">Pelo menos 8 caracteres.</p>}
      </div>
      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-pink-soft">
        {state.error}
      </p>
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "group w-full justify-between")}>
        {submitLabel(signUp, pending)}
        <ArrowChip />
      </button>
    </form>
  );
}
