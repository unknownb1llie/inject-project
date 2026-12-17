import type { ServerEnv } from "@/lib/env";
import type { Game } from "@/server/db/schema";
import { syncGame, type SyncDeps } from "./sync";

const GAMES: Game[] = ["valorant", "steam", "fortnite"];

export type SyncReport = Record<Game, { upserted: number; removed: number } | { error: string }>;

/** Syncs every game; one game failing does not stop the others. */
export async function runFullSync(deps: SyncDeps, env: Pick<ServerEnv, "margins" | "maxPriceCents">, maxPages = 5): Promise<SyncReport> {
  const report: Partial<SyncReport> = {};
  for (const game of GAMES) {
    try {
      report[game] = await syncGame(deps, game, { margin: env.margins[game], maxPriceCents: env.maxPriceCents, maxPages });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("[sync] game failed", { game, message });
      report[game] = { error: message };
    }
  }
  return { valorant: report.valorant ?? { error: "not run" }, steam: report.steam ?? { error: "not run" }, fortnite: report.fortnite ?? { error: "not run" } };
}
