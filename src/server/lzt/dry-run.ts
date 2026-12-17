import type { LztClient } from "./client";

/** Real catalog reads, fake purchases: used whenever payments are fake so no LZT balance is spent. */
export function withDryRunPurchases(client: LztClient): LztClient {
  return {
    search: (game, options) => client.search(game, options),
    getItem: (itemId) => client.getItem(itemId),
    async fastBuy(itemId) {
      return { kind: "ok", login: `demo_${itemId}`, password: `demo-pass-${itemId}` };
    },
  };
}
