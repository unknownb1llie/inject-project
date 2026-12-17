import type { Game } from "@/server/db/schema";
import { ALLOWED_ORIGINS } from "./mappers";
import {
  errorResponseSchema,
  fastBuyResponseSchema,
  getItemResponseSchema,
  lztItemSchema,
  searchResponseSchema,
  type LztItem,
} from "./schemas";

export type SearchOptions = { cursor: string | null; maxCostCents: number };
export type SearchPage = { items: LztItem[]; nextCursor: string | null };

export type FastBuyFailure = "sold" | "price_changed" | "no_balance" | "retry" | "error";
export type FastBuyResult =
  | { kind: "ok"; login: string; password: string; email?: { login: string; password: string } }
  | { kind: FastBuyFailure; message: string };

export interface LztClient {
  search(game: Game, options: SearchOptions): Promise<SearchPage>;
  getItem(itemId: number): Promise<LztItem | null>;
  /** `price` is the item's current price in BRL, as LZT expects. */
  fastBuy(itemId: number, price: number): Promise<FastBuyResult>;
}

export class LztRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "LztRequestError";
  }
}

const GAME_PATH: Record<Game, string> = { valorant: "riot", steam: "steam", fortnite: "epicgames" };

/** Quality floor per game so the catalog isn't flooded with empty accounts. */
const GAME_QUERY: Record<Game, Record<string, string>> = {
  valorant: { valorant_smin: "5" },
  steam: { gmin: "5" },
  fortnite: { smin: "10" },
};
const MIN_COST_BRL = 15;

export function classifyBuyError(errors: string[]): FastBuyFailure {
  const text = errors.join(" ").toLowerCase();
  if (text.includes("retry_request")) return "retry";
  if (text.includes("is sold") || text.includes("was removed") || text.includes("not found")) return "sold";
  if (text.includes("enough money") || text.includes("insufficient")) return "no_balance";
  if (text.includes("price")) return "price_changed";
  return "error";
}

type HttpOptions = {
  baseUrl: string;
  token: string;
  balanceId: string | null;
  fetch?: typeof fetch;
  /** LZT allows ~20 category searches per minute. */
  minSearchIntervalMs?: number;
};

export function createHttpLztClient(options: HttpOptions): LztClient {
  const doFetch = options.fetch ?? fetch;
  const interval = options.minSearchIntervalMs ?? 3100;
  let lastSearchAt = 0;

  async function request(path: string, init: RequestInit & { timeoutMs: number }): Promise<{ status: number; body: unknown }> {
    const res = await doFetch(`${options.baseUrl}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${options.token}`, accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}) },
      signal: AbortSignal.timeout(init.timeoutMs),
      cache: "no-store",
    });
    const body: unknown = await res.json().catch(() => null);
    return { status: res.status, body };
  }

  function errorMessage(status: number, body: unknown): string {
    const parsed = errorResponseSchema.safeParse(body);
    return parsed.success ? parsed.data.errors.join("; ") : `HTTP ${status}`;
  }

  return {
    async search(game, { cursor, maxCostCents }) {
      const wait = lastSearchAt + interval - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      lastSearchAt = Date.now();

      const params = new URLSearchParams({
        currency: "brl",
        order_by: "pdate_to_down",
        pmin: String(MIN_COST_BRL),
        pmax: String(Math.floor(maxCostCents / 100)),
        ...GAME_QUERY[game],
      });
      for (const origin of ALLOWED_ORIGINS) params.append("origin[]", origin);
      if (cursor) params.set("after", cursor);

      const { status, body } = await request(`/${GAME_PATH[game]}?${params}`, { method: "GET", timeoutMs: 90_000 });
      if (status !== 200) throw new LztRequestError(`LZT search ${game} failed: ${errorMessage(status, body)}`, status);
      const page = searchResponseSchema.parse(body);
      const items: LztItem[] = [];
      for (const raw of page.items) {
        const parsed = lztItemSchema.safeParse(raw);
        if (parsed.success) items.push(parsed.data);
        else console.warn("[lzt] skipped unparseable item", { game, issues: parsed.error.issues.slice(0, 3) });
      }
      return { items, nextCursor: page.hasNextPage ? (page.nextCursor ?? null) : null };
    },

    async getItem(itemId) {
      const { status, body } = await request(`/${itemId}`, { method: "GET", timeoutMs: 60_000 });
      if (status === 404) return null;
      if (status !== 200) throw new LztRequestError(`LZT get item ${itemId} failed: ${errorMessage(status, body)}`, status);
      return lztItemSchema.parse(getItemResponseSchema.parse(body).item);
    },

    async fastBuy(itemId, price) {
      try {
        const payload: { price: number; balance_id?: number } = { price };
        if (options.balanceId) payload.balance_id = Number(options.balanceId);
        const { status, body } = await request(`/${itemId}/fast-buy`, { method: "POST", body: JSON.stringify(payload), timeoutMs: 300_000 });
        if (status === 200) {
          const parsed = fastBuyResponseSchema.safeParse(body);
          const login = parsed.success ? parsed.data.item.loginData.login : null;
          const password = parsed.success ? parsed.data.item.loginData.password : null;
          if (!parsed.success || !login || !password) return { kind: "error", message: "fast-buy succeeded without login data" };
          const mail = parsed.data.item.emailLoginData;
          return mail?.login && mail.password
            ? { kind: "ok", login, password, email: { login: mail.login, password: mail.password } }
            : { kind: "ok", login, password };
        }
        const parsedError = errorResponseSchema.safeParse(body);
        const errors = parsedError.success ? parsedError.data.errors : [`HTTP ${status}`];
        return { kind: status === 429 ? "retry" : classifyBuyError(errors), message: errors.join("; ") };
      } catch (error) {
        return { kind: "error", message: error instanceof Error ? error.message : String(error) };
      }
    },
  };
}
