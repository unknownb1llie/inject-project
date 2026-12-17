"use client";

import { useActionState } from "react";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";
import { buyAction, type BuyState } from "./actions";

export function BuyButton({ listingId }: { listingId: number }) {
  const [state, action, pending] = useActionState<BuyState, FormData>(buyAction, { error: null });
  return (
    <form action={action}>
      <input type="hidden" name="listingId" value={listingId} />
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "group w-full justify-between")}>
        {pending ? "Reservando a conta…" : "Comprar com PIX"}
        <ArrowChip />
      </button>
      <p role="alert" aria-live="polite" className="mt-3 min-h-5 text-sm text-pink-soft">
        {state.error}
      </p>
    </form>
  );
}
