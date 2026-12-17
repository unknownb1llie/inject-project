import { randomUUID } from "node:crypto";
import type { AscentClient, Charge } from "./client";

// Placeholder QR for local development: clearly marked as a test, never scannable.
const DEV_QR = `data:image/svg+xml;utf8,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#fff'/><path d='M8 8h26v26H8zM66 8h26v26H66zM8 66h26v26H8z' fill='#131313'/><path d='M14 14h14v14H14zM72 14h14v14H72zM14 72h14v14H14z' fill='#fff'/><text x='66' y='82' font-family='sans-serif' font-size='11' text-anchor='middle' fill='#ff0a8c'>TESTE</text></svg>")}`;

const globalStore = globalThis as unknown as { injectFakeCharges?: Map<string, Charge> };

/**
 * In-memory Ascent for local development (ASCENT_FAKE=true): no money moves.
 * Payments are confirmed through the dev-only simulate route.
 */
export function createFakeAscentClient(): AscentClient {
  globalStore.injectFakeCharges ??= new Map();
  const charges = globalStore.injectFakeCharges;

  const get = (id: string): Charge => {
    const charge = charges.get(id);
    if (!charge) throw new Error(`fake charge ${id} not found`);
    return charge;
  };

  return {
    async createCharge({ orderId }) {
      const charge: Charge = {
        id: randomUUID(),
        status: "pending",
        pixCopyPaste: `00020126580014BR.GOV.BCB.PIX-DEV-${orderId}`,
        pixQr: DEV_QR,
        expiresAt: new Date(Date.now() + 15 * 60_000),
      };
      charges.set(charge.id, charge);
      return charge;
    },
    async getCharge(chargeId) {
      return get(chargeId);
    },
    async refund({ orderId }) {
      return { id: `fake-refund-${orderId}`, status: "completed" };
    },
    async simulate(chargeId, status) {
      const charge = get(chargeId);
      charge.status = status;
      return charge;
    },
  };
}
