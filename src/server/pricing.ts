/** Converts a decimal currency amount from an external API into integer cents. */
export function toCents(amount: number): number {
  return Math.round(Number((amount * 100).toFixed(4)));
}

/** Cost plus margin, rounded up to the next price ending in ,90. */
export function applyMargin(costCents: number, margin: number): number {
  const raw = Math.ceil(costCents * (1 + margin));
  const reais = Math.floor(raw / 100);
  const candidate = reais * 100 + 90;
  return candidate >= raw ? candidate : candidate + 100;
}

export function isSellable(priceCents: number, maxPriceCents: number): boolean {
  return priceCents > 0 && priceCents <= maxPriceCents;
}
