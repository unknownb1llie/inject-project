"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { formatBRL, formatTimeAgo, GAME_NAME } from "@/lib/format";
import type { RecentSale } from "@/server/orders/queries";

const FIRST_DELAY_MS = 6_000;
const VISIBLE_MS = 6_000;
const GAP_MS = 14_000;
// Never distract someone mid-payment or signing in.
const QUIET_PATHS = ["/checkout", "/painel", "/entrar", "/criar-conta"];
const DISMISS_KEY = "inject:sales-toast-dismissed";
const DISMISS_EVENT = "inject:sales-toast-dismiss";

function subscribeDismissed(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  return () => window.removeEventListener(DISMISS_EVENT, onChange);
}
const readDismissed = () => sessionStorage.getItem(DISMISS_KEY) === "1";
// Stay hidden during SSR and hydration; the client snapshot decides after.
const serverDismissed = () => true;

export function SalesToast({ sales }: { sales: RecentSale[] }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, serverDismissed);
  const pathname = usePathname();
  const hidden = dismissed || QUIET_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (hidden || paused) return;
    const timer = setTimeout(
      () => {
        if (visible) {
          setVisible(false);
          setIndex((i) => (i + 1) % sales.length);
        } else {
          setVisible(true);
        }
      },
      visible ? VISIBLE_MS : index === 0 ? FIRST_DELAY_MS : GAP_MS,
    );
    return () => clearTimeout(timer);
  }, [hidden, paused, visible, index, sales.length]);

  if (hidden) return null;
  const sale = sales[index];

  function dismiss() {
    sessionStorage.setItem(DISMISS_KEY, "1");
    window.dispatchEvent(new Event(DISMISS_EVENT));
  }

  return (
    <aside
      aria-label="Vendas recentes"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`fixed bottom-3 left-3 z-30 w-[min(340px,calc(100vw-1.5rem))] transition-[opacity,translate] duration-500 ease-snap sm:bottom-5 sm:left-5 ${visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
    >
      <div className="flex items-start gap-3 rounded-[20px] bg-card-2/95 p-3 pr-2 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),0_18px_40px_-18px_rgb(0_0_0/0.9)] backdrop-blur-xl">
        <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-ok/12 text-ok">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M2.5 7.5 5.5 10.5 11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Conta de {GAME_NAME[sale.game]} entregue</p>
          <p className="mt-0.5 truncate text-[13px] text-mute" title={sale.title}>
            {sale.title}
          </p>
          <p className="mt-1.5 flex items-center justify-between gap-3 text-[13px]">
            <span className="font-medium tabular-nums">{formatBRL(sale.priceCents)}</span>
            <span className="text-mute">{formatTimeAgo(new Date(sale.soldAt), new Date())}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fechar avisos de vendas"
          className="grid size-7 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-white/[0.06] hover:text-bone"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
            <path d="m1 1 8 8M9 1 1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
