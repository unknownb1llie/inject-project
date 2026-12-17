import type { Game } from "@/server/db/schema";
import type { LztClient } from "./client";
import fortnite from "./fixtures/fortnite.json";
import steam from "./fixtures/steam.json";
import valorant from "./fixtures/valorant.json";
import { lztItemSchema, type LztItem } from "./schemas";

const parseAll = (items: unknown[]): LztItem[] => items.map((raw) => lztItemSchema.parse(raw));

/** Offline LZT stand-in backed by real, trimmed listings. Purchases return fake credentials. */
export function createFixtureLztClient(): LztClient {
  const byGame: Record<Game, LztItem[]> = {
    valorant: parseAll(valorant),
    steam: parseAll(steam),
    fortnite: parseAll(fortnite),
  };
  const all = Object.values(byGame).flat();

  return {
    async search(game) {
      return { items: byGame[game], nextCursor: null };
    },
    async getItem(itemId) {
      return all.find((i) => i.item_id === itemId) ?? null;
    },
    async fastBuy(itemId) {
      if (!all.some((i) => i.item_id === itemId)) return { kind: "sold", message: "This item is sold." };
      return { kind: "ok", login: `demo_${itemId}`, password: `demo-pass-${itemId}` };
    },
  };
}
