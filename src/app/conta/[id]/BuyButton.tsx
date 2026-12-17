"use client";

import { useActionState } from "react";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { buyAction, type BuyState } from "./actions";

export function BuyButton({ listingId }: { listingId: number }) {
  const [state, action, pending] = useActionState<BuyState, FormData>(buyAction, { error: null });
  const repriced = state.newPriceCents !== undefined;
  return (
    <form action={action}>
      <input type="hidden" name="listingId" value={listingId} />
      {repriced && (
        <p role="status" className="mb-3 rounded-2xl bg-warn/10 px-4 py-3 text-sm leading-relaxed text-warn">
          O vendedor mudou o valor dessa conta. O preço novo já está acima. Confirme para gerar o PIX.
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "group w-full justify-between")}>
        {pending ? "Reservando a conta…" : repriced ? `Comprar por ${formatBRL(state.newPriceCents ?? 0)}` : "Comprar com PIX"}
        <ArrowChip />
      </button>
      <p role="alert" aria-live="polite" className="mt-3 min-h-5 text-sm text-pink-soft">
        {state.error}
      </p>
    </form>
  );
}
