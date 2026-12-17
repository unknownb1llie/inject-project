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
