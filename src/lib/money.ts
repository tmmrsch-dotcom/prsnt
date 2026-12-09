// Money helpers. All amounts are integer cents.

export const MIN_CONTRIBUTION_CENTS = 100; // €1
export const MAX_CONTRIBUTION_CENTS = 1_000_000; // €10,000
export const QUICK_AMOUNTS_CENTS = [500, 1000, 2500, 5000];

export function formatMoney(cents: number, currency = "EUR", opts: { decimals?: "auto" | "always" } = {}) {
  const whole = cents % 100 === 0;
  const decimals = opts.decimals === "always" || !whole ? 2 : 0;
  // nl-NL formatting per the brand book: €1.299, €25,75
  return new Intl.NumberFormat("nl-NL", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
    .format(cents / 100)
    .replace(/\u00a0|\s/g, "");
}

/** Parse "12", "12.5", "12,50", "€ 1.299,00" into cents. Returns null if invalid. */
export function parseMoneyToCents(raw: string): number | null {
  let s = raw.replace(/[€\s]/g, "").trim();
  if (!s) return null;
  // Dutch style "1.299,00" -> "1299.00"; "12,50" -> "12.50"
  if (s.includes(",")) {
    s = s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

export function remainingCents(item: { targetCents: number; fundedCents: number }) {
  return Math.max(0, item.targetCents - item.fundedCents);
}

export function fundedPercent(item: { targetCents: number; fundedCents: number }) {
  if (item.targetCents <= 0) return 0;
  return Math.min(100, Math.round((item.fundedCents / item.targetCents) * 100));
}
