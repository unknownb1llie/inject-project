"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/CopyButton";
import { revealCredentialsAction, type RevealResult } from "./actions";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-black/25 py-1.5 pl-4 pr-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-mute">{label}</p>
        <p className="truncate font-mono text-sm">{value}</p>
      </div>
      <CopyButton value={value} className="h-9 px-4 text-sm" />
    </div>
  );
}

export function CredentialReveal({ orderId }: { orderId: string }) {
  const [result, setResult] = useState<RevealResult | null>(null);
  const [pending, start] = useTransition();

  if (result?.ok) {
    const { credentials: c } = result;
    return (
      <div className="space-y-2">
        <Field label="Login" value={c.login} />
        <Field label="Senha" value={c.password} />
        {c.email && (
          <>
            <Field label="E-mail da conta" value={c.email.login} />
            <Field label="Senha do e-mail" value={c.email.password} />
          </>
        )}
        <p className="pt-1 text-xs text-mute">Troque a senha e o e-mail assim que entrar.</p>
      </div>
    );
  }

  return (
    <div>
      <button type="button" disabled={pending} onClick={() => start(async () => setResult(await revealCredentialsAction(orderId)))} className={buttonClass("primary", "md", "w-full")}>
        {pending ? "Abrindo…" : "Mostrar login e senha"}
      </button>
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-sm text-pink-soft">
          {result.error}
        </p>
      )}
    </div>
  );
}
