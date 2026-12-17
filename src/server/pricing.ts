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

/** Share of the configured margin we still accept when the LZT cost drifts after a price was shown. */
const MIN_MARGIN_SHARE = 0.5;

/**
 * True when selling at `priceCents` still keeps at least half the margin over a (possibly new) cost.
 * LZT converts most listings from USD/RUB, so the BRL cost moves with the exchange rate every few minutes.
 */
export function coversCost(priceCents: number, costCents: number, margin: number): boolean {
  return priceCents >= Math.ceil(costCents * (1 + margin * MIN_MARGIN_SHARE));
}
