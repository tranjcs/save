import type { Cents } from "./types";

const full = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** "$1,199.99" — always two decimals. Use in tables and cards. */
export function formatMoney(cents: Cents): string {
  return full.format(cents / 100);
}

/** "$120" or "$47.50" — drops ".00". Use in sentences and notifications. */
export function formatMoneyShort(cents: Cents): string {
  return cents % 100 === 0 ? whole.format(cents / 100) : full.format(cents / 100);
}

/** Parse "1,199.99" / "$1199" into cents. Returns NaN when invalid. */
export function parseMoney(input: string): Cents {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return Number.NaN;
  return Math.round(Number.parseFloat(cleaned) * 100);
}

/** Round a price down to a retail-looking "x.99" (or keep whole-dollar prices whole). */
export function retailRound(cents: Cents, style: "99" | "00" = "99"): Cents {
  const dollars = Math.max(1, Math.floor(cents / 100));
  return style === "99" ? dollars * 100 - 1 : dollars * 100;
}
