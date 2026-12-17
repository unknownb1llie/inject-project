import type { OrderKind, orderStatusEnum } from "@/server/db/schema";

export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type StatusTone = "wait" | "work" | "ok" | "off" | "alert";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  pending_payment: { label: "Aguardando PIX", tone: "wait" },
  paid: { label: "Pago, comprando a conta", tone: "work" },
  purchasing: { label: "Pago, comprando a conta", tone: "work" },
  delivered: { label: "Entregue", tone: "ok" },
  expired: { label: "PIX expirado", tone: "off" },
  canceled: { label: "Cancelado", tone: "off" },
  refunding: { label: "Devolvendo o PIX", tone: "work" },
  refunded: { label: "PIX devolvido", tone: "off" },
  needs_attention: { label: "Em análise", tone: "alert" },
};

export const TONE_CLASS: Record<StatusTone, string> = {
  wait: "bg-warn/15 text-warn",
  work: "bg-pink/15 text-pink-soft",
  ok: "bg-ok/15 text-ok",
  off: "bg-white/[0.06] text-mute",
  alert: "bg-warn/15 text-warn",
};

/** Statuses after which the checkout page stops polling. Expired/canceled are not final: a late PIX still gets paid or refunded. */
export const FINAL_STATUSES: ReadonlySet<OrderStatus> = new Set(["delivered", "refunded", "needs_attention"]);

const GIFT_CARD_LABEL: Partial<Record<OrderStatus, string>> = {
  paid: "Pago, enviando os VP",
  delivered: "VP enviados",
  refunding: "Devolvendo o PIX",
};

/** Status label for an order; gift cards are delivered by hand, so "paid" means something else. */
export function statusLabel(status: OrderStatus, kind: OrderKind): string {
  return (kind === "gift_card" ? GIFT_CARD_LABEL[status] : undefined) ?? ORDER_STATUS[status].label;
}
