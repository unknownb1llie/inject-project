import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { formatBRL, GAME_NAME } from "@/lib/format";
import { ORDER_STATUS, statusLabel, TONE_CLASS } from "@/lib/order-status";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db/client";
import { listOrdersForUser, type OrderView } from "@/server/orders/queries";
import { CredentialReveal } from "./CredentialReveal";

export const metadata: Metadata = { title: "Meus pedidos", robots: { index: false } };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

function OrderCard({ order }: { order: OrderView }) {
  const meta = ORDER_STATUS[order.status];
  return (
    <article id={`pedido-${order.id}`} className="card scroll-mt-28 p-2">
      <div className="card-inner grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium">{order.kind === "gift_card" ? "Valorant Points" : GAME_NAME[order.game]}</span>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${TONE_CLASS[meta.tone]}`}>{statusLabel(order.status, order.kind)}</span>
          </div>
          <h2 className="mt-3 line-clamp-2 font-medium leading-snug">{order.title}</h2>
          <p className="mt-1 text-sm text-mute">
            {dateFmt.format(order.createdAt)} · Pedido {order.id.slice(0, 8)}
          </p>
        </div>
        <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums sm:text-right">{formatBRL(order.priceCents)}</p>
      </div>
      <div className="px-3 pb-2 pt-3">
        {order.kind === "account" && order.status === "delivered" && <CredentialReveal orderId={order.id} />}
        {order.kind === "gift_card" && order.status === "paid" && <p className="px-1 py-2 text-sm text-mute">Pagamento confirmado. Os VP chegam na sua conta Riot.</p>}
        {order.kind === "gift_card" && order.status === "delivered" && <p className="px-1 py-2 text-sm text-mute">VP enviados para a sua conta Riot.</p>}
        {order.status === "pending_payment" && (
          <Link href={`/checkout/${order.id}`} className={buttonClass("primary", "md", "w-full")}>
            Pagar com PIX
          </Link>
        )}
        {order.kind === "account" && (order.status === "paid" || order.status === "purchasing") && <p className="px-1 py-2 text-sm text-mute">Pagamento confirmado. A conta aparece aqui em instantes.</p>}
        {order.status === "needs_attention" && <p className="px-1 py-2 text-sm text-mute">Estamos resolvendo: ou entregamos a conta ou devolvemos o PIX.</p>}
        {(order.status === "refunding" || order.status === "refunded") && <p className="px-1 py-2 text-sm text-mute">A conta saiu do mercado antes da compra. O PIX volta para você.</p>}
        {(order.status === "expired" || order.status === "canceled") && <p className="px-1 py-2 text-sm text-mute">PIX não confirmado a tempo. Se você pagou em cima da hora, o pedido atualiza sozinho: entregamos a conta ou devolvemos o PIX.</p>}
      </div>
    </article>
  );
}

async function Orders() {
  const user = await requireUser("/painel");
  const orders = await listOrdersForUser(db(), user.id);

  return (
    <>
      <p className="mb-6 px-2 text-lg text-mute">Olá, {user.name}. Aqui ficam seus pedidos e os logins das contas compradas.</p>
      {orders.length === 0 ? (
        <div className="card grid place-items-center gap-4 px-6 py-20 text-center">
          <p className="text-xl font-semibold">Você ainda não comprou nenhuma conta.</p>
          <p className="max-w-sm text-mute">Escolha uma no catálogo. Depois do PIX, o login aparece aqui.</p>
          <Link href="/valorant" className={buttonClass("primary", "md")}>
            Ver contas
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-6 sm:px-4">
      <h1 className="mb-3 px-2 text-[clamp(2rem,4vw,3rem)] font-semibold leading-none">Meus pedidos</h1>
      <Suspense fallback={<div className="card mt-6 h-72 animate-pulse" aria-busy="true" aria-label="Carregando pedidos" />}>
        <Orders />
      </Suspense>
    </div>
  );
}
