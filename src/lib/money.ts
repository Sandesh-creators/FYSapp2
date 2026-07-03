// ─────────────────────────────────────────────────────────────
// Money & payment-method helpers (mock gateway, PCI-safe)
// ─────────────────────────────────────────────────────────────
// We store ONLY masked/tokenized values — never raw card or account
// numbers. These helpers normalize, validate, and mask input.
// ─────────────────────────────────────────────────────────────

import { currency } from "@/lib/utils";

/** Single source of truth for the demo flat-rate payout per resolved ticket. */
export const FLAT_RATE_CENTS = 8500; // $85.00

// ---------- Types (mirror the JSON shapes stored on User) ----------

export type CardBrand = "VISA" | "MASTERCARD" | "AMEX" | "DISCOVER" | "UNKNOWN";

export type PaymentMethod = {
  id: string;
  brand: CardBrand;
  last4: string;
  expMonth: number; // 1..12
  expYear: number; // e.g. 2027
  holderName: string;
};

export type PayoutDetails = {
  accountHolder: string;
  bankName: string;
  accountLast4: string;
  routingLast4: string;
  currency: string; // "USD"
};

// ---------- Currency (cents-based to avoid float errors) ----------

export function centsToCurrency(cents: number): string {
  return currency(cents / 100);
}

// ---------- Card masking ----------

/** Detect the card brand from the prefix (BIN/IIN). */
export function detectBrand(rawNumber: string): CardBrand {
  const n = rawNumber.replace(/\D/g, "");
  if (/^4/.test(n)) return "VISA";
  if (/^5[1-5]/.test(n) || /^2(2[2-9]|[3-6]\d|7[01|72])/.test(n)) return "MASTERCARD";
  if (/^3[47]/.test(n)) return "AMEX";
  if (/^6(011|5)/.test(n)) return "DISCOVER";
  return "UNKNOWN";
}

const BRAND_LABEL: Record<CardBrand, string> = {
  VISA: "Visa",
  MASTERCARD: "Mastercard",
  AMEX: "Amex",
  DISCOVER: "Discover",
  UNKNOWN: "Card",
};

export function brandLabel(brand: CardBrand): string {
  return BRAND_LABEL[brand] ?? "Card";
}

/**
 * Luhn check — validates a card number's check digit. Used by the mock
 * gateway to reject obviously invalid numbers.
 */
export function luhnValid(rawNumber: string): boolean {
  const n = rawNumber.replace(/\D/g, "");
  if (n.length < 13 || n.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = n.length - 1; i >= 0; i--) {
    let d = parseInt(n[i], 10);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/** Mask a card number down to just the last 4 digits. */
export function maskCardNumber(rawNumber: string): { brand: CardBrand; last4: string } {
  const n = rawNumber.replace(/\D/g, "");
  return {
    brand: detectBrand(n),
    last4: n.slice(-4),
  };
}

/** Render a masked card for display: "Visa •••• •••• •••• 4242". */
export function formatMaskedCard(brand: CardBrand, last4: string): string {
  return `${brandLabel(brand)} •••• •••• •••• ${last4}`;
}

// ---------- Bank account masking ----------

/** Mask an account number down to its last 4 digits. */
export function maskAccountNumber(raw: string): string {
  return raw.replace(/\D/g, "").slice(-4);
}

/** Mask a routing number down to its last 4 digits. */
export function maskRoutingNumber(raw: string): string {
  return raw.replace(/\D/g, "").slice(-4);
}

// ---------- Expiry validation ----------

/** Validate an expiry string like "MM/YY" or "MM/YYYY". Returns {month, year} or null. */
export function parseExpiry(
  input: string
): { month: number; year: number } | null {
  const m = input.trim().match(/^(\d{1,2})\s*\/\s*(\d{2}|\d{4})$/);
  if (!m) return null;
  const month = parseInt(m[1], 10);
  let year = parseInt(m[2], 10);
  if (year < 100) year += 2000;
  if (month < 1 || month > 12) return null;
  return { month, year };
}

/** True if the expiry month/year is in the future relative to `now`. */
export function expiryIsValid(
  month: number,
  year: number,
  now: Date = new Date()
): boolean {
  // Whole month is valid through the last day of that month.
  const endOfMonth = new Date(year, month, 1, 0, 0, 0); // first day of next month
  return endOfMonth > now;
}

// ---------- Misc ----------

/** Generate a mock transaction/gateway reference, e.g. "PO-2026-0001". */
export function payoutReference(seq: number, now: Date = new Date()): string {
  return `PO-${now.getFullYear()}-${String(seq).padStart(4, "0")}`;
}
