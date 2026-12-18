import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatBRL, GAME_NAME } from "@/lib/format";
import { isRecentPurchase, orderContentId } from "@/lib/meta-pixel";
import { serverEnv } from "@/lib/env";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db/client";
import { readOrderAccess } from "@/server/order-access";
import { getOrder } from "@/server/orders/queries";
import { CheckoutStatus } from "./CheckoutStatus";

export const metadata: Metadata = { title: "Pagamento", robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

async function Checkout({ params }: Props) {
  const { id } = await params;
  const access = await readOrderAccess(id);
  const order = await getOrder(db(), access, id);
  if (!order) {
    // Signed out with no guest cookie: maybe it is their order and the session expired.
    if (!access.userId && !access.token) await requireUser(`/checkout/${id}`);
    notFound();
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_360px] lg:items-start">
      <CheckoutStatus
        orderId={order.id}
        kind={order.kind}
        guest={access.token !== null}
        game={order.game}
        initialStatus={order.status}
        pixCopyPaste={order.pixCopyPaste}
        pixQr={order.pixQr}
        expiresAt={order.expiresAt?.toISOString() ?? null}
        canSimulate={serverEnv().ascent.fake}
        contentId={orderContentId(order)}
        priceCents={order.priceCents}
        reportPurchase={!serverEnv().ascent.fake && isRecentPurchase(order.paidAt)}
      />
      <aside className="card space-y-4 p-5">
        <p className="text-sm text-mute">Resumo</p>
        <div>
          <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium">{order.kind === "gift_card" ? "Valorant Points" : GAME_NAME[order.game]}</span>
          <p className="mt-3 line-clamp-3 font-medium leading-snug">{order.title}</p>
        </div>
        <div className="flex items-end justify-between border-t border-white/[0.06] pt-4">
          <span className="text-mute">Total no PIX</span>
          <span className="text-3xl font-semibold tracking-[-0.03em] tabular-nums">{formatBRL(order.priceCents)}</span>
        </div>
      </aside>
    </div>
  );
}

export default function CheckoutPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-6 sm:px-4">
      <h1 className="mb-6 px-2 text-[clamp(2rem,4vw,3rem)] font-semibold leading-none">Pagamento</h1>
      <Suspense fallback={<div className="card h-[420px] animate-pulse" aria-busy="true" aria-label="Carregando pedido" />}>
        <Checkout params={params} />
      </Suspense>
    </div>
  );
}
