"use client";

import { useActionState } from "react";
import { GuestFields } from "@/components/checkout/GuestFields";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import { buyAction, type BuyState } from "./actions";

export function BuyButton({ listingId, signedIn }: { listingId: number; signedIn: boolean }) {
  const [state, action, pending] = useActionState<BuyState, FormData>(buyAction, { error: null });
  const repriced = state.newPriceCents !== undefined;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="listingId" value={listingId} />
      {!signedIn && <GuestFields values={state.values} field={state.field} error={state.error} next={`/conta/${listingId}`} />}
      {repriced && (
        <p role="status" className="rounded-2xl bg-warn/10 px-4 py-3 text-sm leading-relaxed text-warn">
          O vendedor mudou o valor dessa conta. O preço novo já está acima. Confirme para gerar o PIX.
        </p>
      )}
      <div>
        <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "group w-full justify-between")}>
          {pending ? "Reservando a conta…" : repriced ? `Comprar por ${formatBRL(state.newPriceCents ?? 0)}` : "Comprar com PIX"}
          <ArrowChip />
        </button>
        {!state.field && (
          <p role="alert" aria-live="polite" className="mt-3 min-h-5 text-sm text-pink-soft">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
