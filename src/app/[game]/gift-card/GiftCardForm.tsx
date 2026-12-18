"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { GuestFields } from "@/components/checkout/GuestFields";
import { ArrowChip } from "@/components/ui/ArrowChip";
import { buttonClass } from "@/components/ui/button";
import { formatBRL, formatCount } from "@/lib/format";
import { giftCardContentId, trackViewContent } from "@/lib/meta-pixel";
import type { GiftCard } from "@/server/giftcards";
import { buyGiftCardAction, type GiftCardState } from "./actions";
import { RiotIdFields } from "./RiotIdFields";

const VP_ICON = "https://media.valorant-api.com/currencies/85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741/displayicon.png";

export function GiftCardForm({ cards, signedIn }: { cards: readonly GiftCard[]; signedIn: boolean }) {
  const [state, action, pending] = useActionState<GiftCardState, FormData>(buyGiftCardAction, { error: null });
  const [vp, setVp] = useState<number | null>(null);
  const choose = (card: GiftCard) => {
    setVp(card.vp);
    trackViewContent({ contentId: giftCardContentId(card.vp), priceCents: card.priceCents });
  };
  const selected = cards.find((c) => c.vp === vp) ?? null;

  return (
    <form action={action} className="grid gap-3 lg:grid-cols-[1fr_380px] lg:items-start">
      <fieldset className="card p-5 sm:p-6">
        <legend className="sr-only">Pacote de VP</legend>
        <RiotIdFields riot={state.riot} field={state.field} error={state.error} />
        <p className="mb-4 mt-7 text-lg font-semibold">Quantos VP?</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {cards.map((card) => (
            <label
              key={card.vp}
              className="group relative flex cursor-pointer items-center gap-3 rounded-[var(--radius-inner)] bg-card-2 p-3.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.05)] transition-[box-shadow,background-color] duration-200 hover:bg-white/[0.06] has-[:checked]:bg-pink/10 has-[:checked]:shadow-[inset_0_0_0_1.5px_var(--color-pink)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pink"
            >
              <input type="radio" name="vp" value={card.vp} required defaultChecked={state.vp === card.vp} onChange={() => choose(card)} className="sr-only" />
              <Image src={VP_ICON} alt="" width={28} height={28} className="size-7 shrink-0" />
              <span className="min-w-0">
                <span className="block font-semibold tabular-nums tracking-[-0.02em]">{formatCount(card.vp)} VP</span>
                <span className="block text-sm text-mute tabular-nums group-has-[:checked]:text-pink-soft">{formatBRL(card.priceCents)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <aside className="card space-y-5 p-5 lg:sticky lg:top-24">
        <div>
          <p className="text-sm text-mute">Total no PIX</p>
          <p className="text-4xl font-semibold tracking-[-0.04em] tabular-nums">{selected ? formatBRL(selected.priceCents) : "—"}</p>
          <p className="mt-1 text-sm text-mute">{selected ? `${formatCount(selected.vp)} Valorant Points` : "Escolha um valor ao lado."}</p>
        </div>
        {!signedIn && <GuestFields values={state.values} field={state.field === "name" || state.field === "email" ? state.field : undefined} error={state.error} next="/valorant/gift-card" />}
        <div>
          <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "group w-full justify-between")}>
            {pending ? "Gerando o PIX…" : "Comprar com PIX"}
            <ArrowChip />
          </button>
          {!state.field && (
            <p role="alert" aria-live="polite" className="mt-3 min-h-5 text-sm text-pink-soft">
              {state.error}
            </p>
          )}
        </div>
        <ul className="space-y-2.5 border-t border-white/[0.06] pt-5 text-sm text-mute">
          <li>Depois que o PIX cai, colocamos os VP na conta Riot informada.</li>
          <li>Só para contas da região Brasil.</li>
          <li>Confira o Riot ID: VP enviados não podem ser trocados de conta.</li>
        </ul>
      </aside>
    </form>
  );
}
