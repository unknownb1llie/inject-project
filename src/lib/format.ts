export const GAMES = ["valorant", "steam", "fortnite"] as const;
export type GameSlug = (typeof GAMES)[number];

export const GAME_NAME: Record<GameSlug, string> = { valorant: "Valorant", steam: "Steam", fortnite: "Fortnite" };

export function parseGame(value: string): GameSlug | null {
  return GAMES.find((g) => g === value) ?? null;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const count = new Intl.NumberFormat("pt-BR");

export function formatBRL(cents: number): string {
  return brl.format(cents / 100);
}

export function formatCount(value: number): string {
  return count.format(value);
}

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "always" });

export function formatTimeAgo(date: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return relative.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relative.format(-hours, "hour");
  return relative.format(-Math.floor(hours / 24), "day");
}
