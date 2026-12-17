import { randomUUID } from "node:crypto";
import type { AscentClient, Charge } from "./client";

// 1x1 pink PNG standing in for the PIX QR code in local development.
const DEV_QR =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";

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
