"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/CopyButton";
import { CredentialReveal } from "@/app/painel/CredentialReveal";
import { trackOncePerOrder } from "@/lib/meta-pixel";
import { FINAL_STATUSES, ORDER_STATUS, statusLabel, TONE_CLASS, type OrderStatus } from "@/lib/order-status";
import type { OrderKind } from "@/server/db/schema";
import { simulatePaymentAction } from "./actions";

const POLL_MS = 4000;

type Props = {
  orderId: string;
  kind: OrderKind;
  /** Bought without an account: the login is shown here, since there is no panel to send them to. */
  guest: boolean;
  game: string;
  initialStatus: OrderStatus;
  pixCopyPaste: string | null;
  pixQr: string | null;
  expiresAt: string | null;
  canSimulate: boolean;
  contentId: string;
  priceCents: number;
  /** False for simulated payments and for orders paid too long ago to count again. */
  reportPurchase: boolean;
};

function useCountdown(expiresAt: string | null) {
  // Starts empty so server and client render the same markup; the clock only runs after mount.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  if (!expiresAt || now === null) return null;
  const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
}

function useOrderStatus(orderId: string, initial: OrderStatus) {
  const [status, setStatus] = useState(initial);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (FINAL_STATUSES.has(status)) return;
    let cancelled = false;
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body: { status: OrderStatus } = await res.json();
        if (!cancelled) {
          setOffline(false);
          setStatus(body.status);
        }
      } catch (error) {
        console.warn("[checkout] status poll failed", { orderId, error });
        if (!cancelled) setOffline(true);
      }
    }, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [orderId, status]);
  return { status, offline };
}

function useOrderTracking(status: OrderStatus, { orderId, contentId, priceCents, reportPurchase }: Props) {
  useEffect(() => {
    const product = { contentId, priceCents };
    if (status === "pending_payment") trackOncePerOrder("InitiateCheckout", orderId, product);
    const paid = status === "paid" || status === "purchasing" || status === "delivered";
    if (paid && reportPurchase) trackOncePerOrder("Purchase", orderId, product);
  }, [status, orderId, contentId, priceCents, reportPurchase]);
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid place-items-center gap-4 px-4 py-14 text-center">
      <p className="text-2xl font-semibold">{title}</p>
      {children}
    </div>
  );
}

export function CheckoutStatus(props: Props) {
  const { orderId, kind, guest, game, initialStatus, pixCopyPaste, pixQr, expiresAt, canSimulate } = props;
  const { status, offline } = useOrderStatus(orderId, initialStatus);
  useOrderTracking(status, props);
  const countdown = useCountdown(expiresAt);
  const [simulating, startSimulate] = useTransition();
  const meta = ORDER_STATUS[status];

  return (
    <div className="card p-2">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-sm text-mute">Status do pedido</p>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${TONE_CLASS[meta.tone]}`} role="status">
          {statusLabel(status, kind)}
        </span>
      </div>

      <div className="card-inner">
        {status === "pending_payment" && (
          <div className="grid gap-6 p-5 sm:grid-cols-[220px_1fr] sm:items-center">
            <div className="mx-auto w-full max-w-[220px] rounded-2xl bg-white p-3">
              {pixQr ? (
                <Image src={pixQr} alt="QR code do PIX" width={196} height={196} unoptimized className="aspect-square w-full" />
              ) : (
                <div className="aspect-square" />
              )}
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-lg font-semibold">Escaneie com o app do seu banco</p>
                <p className="mt-1 text-mute">
                  Ou use o PIX copia e cola. A conta fica reservada por{" "}
                  <span className="font-semibold text-bone tabular-nums">{countdown ?? "15:00"}</span>.
                </p>
              </div>
              {pixCopyPaste && (
                <div className="space-y-2">
                  <label htmlFor="pix-code" className="text-sm text-mute">
                    PIX copia e cola
                  </label>
                  <input id="pix-code" readOnly value={pixCopyPaste} onFocus={(e) => e.currentTarget.select()} className="w-full truncate rounded-xl bg-black/30 px-4 py-3 font-mono text-xs text-bone/80 outline-none" />
                  <CopyButton value={pixCopyPaste} label="Copiar código PIX" variant="primary" className="w-full" />
                </div>
              )}
              {canSimulate && (
                <button
                  type="button"
                  disabled={simulating}
                  onClick={() => startSimulate(async () => void (await simulatePaymentAction(orderId)))}
                  className={buttonClass("secondary", "md", "w-full border border-dashed border-white/20")}
                >
                  {simulating ? "Simulando…" : "Simular pagamento (modo de teste)"}
                </button>
              )}
              {offline && <p className="text-sm text-warn">Sem conexão. Tentando de novo…</p>}
            </div>
          </div>
        )}

        {kind === "gift_card" && status === "paid" && (
          <Panel title="Pagamento confirmado">
            <p className="max-w-sm text-mute">Vamos colocar os VP na conta Riot que você informou. Avisamos por email quando entrarem.</p>
          </Panel>
        )}

        {kind === "gift_card" && status === "delivered" && (
          <Panel title="VP enviados">
            <p className="max-w-sm text-mute">Os VP já foram enviados para a sua conta Riot.</p>
          </Panel>
        )}

        {kind === "account" && (status === "paid" || status === "purchasing") && (
          <Panel title="Pagamento confirmado">
            <span aria-hidden className="size-10 animate-spin rounded-full border-2 border-pink/25 border-t-pink" />
            <p className="max-w-sm text-mute">Estamos comprando a conta no mercado. Leva alguns segundos; não precisa ficar nesta página.</p>
          </Panel>
        )}

        {kind === "account" && status === "delivered" && (
          <Panel title="Conta entregue">
            {guest ? (
              <div className="w-full max-w-md text-left">
                <p className="mb-4 text-center text-mute">Guarde estes dados: sem cadastro, eles ficam só neste navegador.</p>
                <CredentialReveal orderId={orderId} />
              </div>
            ) : (
              <>
                <p className="max-w-sm text-mute">O login e a senha já estão no seu painel.</p>
                <Link href={`/painel#pedido-${orderId}`} className={buttonClass("primary", "md")}>
                  Ver login e senha
                </Link>
              </>
            )}
          </Panel>
        )}

        {(status === "expired" || status === "canceled") && (
          <Panel title="O PIX expirou">
            <p className="max-w-sm text-mute">Se você não pagou, nada foi cobrado: gere um PIX novo se a conta ainda estiver no estoque. Se pagou em cima da hora, aguarde nesta página: entregamos a conta ou devolvemos o PIX.</p>
            <Link href={`/${game}`} className={buttonClass("secondary", "md")}>
              Voltar ao catálogo
            </Link>
          </Panel>
        )}

        {(status === "refunding" || status === "refunded") && (
          <Panel title="A conta saiu do mercado">
            <p className="max-w-sm text-mute">Ela foi vendida antes de concluirmos a compra. {status === "refunded" ? "Seu PIX foi devolvido." : "Seu PIX está sendo devolvido automaticamente."}</p>
            <Link href={`/${game}`} className={buttonClass("secondary", "md")}>
              Escolher outra conta
            </Link>
          </Panel>
        )}

        {status === "needs_attention" && (
          <Panel title="Estamos verificando seu pedido">
            <p className="max-w-sm text-mute">Algo saiu do normal na compra. Seu pagamento está registrado e vamos resolver: ou entregamos a conta ou devolvemos o PIX.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}
