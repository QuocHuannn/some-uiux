// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/money-input/money-input.tsx via https://uiarc.dev/r/money-input.json (fetched 2026-12-15).
// Pure parts of Money Input: currency facts from Intl, the draft model (digits with an optional "."), grouping, paste
// parsing and caret bookkeeping. No React. Exported for tests.

export interface CurrencyInfo {
  code: string;
  /** Narrow symbol: "$", "€", "¥". */
  symbol: string;
  /** Where the locale writes the symbol: "$12" or "12 €". */
  position: "prefix" | "suffix";
  /** Minor-unit digits: 2 for USD, 0 for JPY. */
  digits: number;
  /** "US dollar", capitalised. */
  name: string;
  full: Intl.NumberFormat;
  whole: Intl.NumberFormat;
}

/** Largest integer part the field takes: 12 digits stays inside Number's exact range even in minor units. */
export const MAX_INTEGER_DIGITS = 12;

const infoCache = new Map<string, CurrencyInfo>();

/** What a currency looks like in a locale, read from Intl and cached. */
export function currencyInfo(code: string, locale: string): CurrencyInfo {
  const key = `${locale}:${code}`;
  const hit = infoCache.get(key);
  if (hit) return hit;
  const base = { style: "currency", currency: code, currencyDisplay: "narrowSymbol", numberingSystem: "latn" } as const;
  const full = new Intl.NumberFormat(locale, base);
  const parts = full.formatToParts(1);
  const symbolAt = parts.findIndex((p) => p.type === "currency");
  const numberAt = parts.findIndex((p) => p.type === "integer");
  let name = code;
  try {
    name = new Intl.DisplayNames([locale], { type: "currency" }).of(code) ?? code;
  } catch {
    /* Older engines keep the code. */
  }
  const info: CurrencyInfo = {
    code,
    symbol: parts[symbolAt]?.value ?? code,
    position: symbolAt < numberAt ? "prefix" : "suffix",
    digits: full.resolvedOptions().maximumFractionDigits ?? 2,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    full,
    whole: new Intl.NumberFormat(locale, { ...base, maximumFractionDigits: 0, minimumFractionDigits: 0 }),
  };
  infoCache.set(key, info);
  return info;
}

/** The group and decimal marks of a locale, in Latin digits. */
export function localeSymbols(locale: string) {
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn" }).formatToParts(12345.6);
  return { group: parts.find((p) => p.type === "group")?.value ?? ",", decimal: parts.find((p) => p.type === "decimal")?.value ?? "." };
}

/* A draft is the amount as typed in one canonical form: digits with an optional ".", such as "1234.5". */

/** "12.5" with 2 digits is 1250 minor units; "" is null. */
export function toMinor(draft: string, digits: number): number | null {
  if (!draft) return null;
  const [whole, fraction = ""] = draft.split(".");
  return Number(whole || "0") * 10 ** digits + Number(fraction.padEnd(digits, "0").slice(0, digits) || "0");
}

/** 1250 with 2 digits is "12.50"; null is "". */
export function fromMinor(minor: number | null | undefined, digits: number) {
  if (minor === null || minor === undefined || !Number.isFinite(minor)) return "";
  const text = String(Math.round(Math.abs(minor))).padStart(digits + 1, "0");
  return digits ? `${text.slice(0, text.length - digits)}.${text.slice(text.length - digits)}` : text;
}

/** A draft the way it reads back once settled: the fraction padded to the currency, leading zeros gone. */
export function settleDraft(draft: string, digits: number) {
  return draft ? fromMinor(toMinor(draft, digits), digits) : "";
}

/** Carries a draft across currencies with different minor units, keeping the major amount (12.50 USD → 12 JPY). */
export function convertDraft(draft: string, digits: number) {
  if (!draft) return "";
  const [whole = "", fraction] = draft.split(".");
  if (!digits) return whole || "0";
  return fraction === undefined ? whole : `${whole}.${fraction.slice(0, digits)}`;
}

/** The draft as the field shows it: grouped integer, the locale's decimal mark. */
export function displayOf(draft: string, symbols: { group: string; decimal: string }) {
  if (!draft) return "";
  const [whole = "", fraction] = draft.split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, symbols.group) + (fraction !== undefined ? symbols.decimal + fraction : "");
}

/**
 * What is still missing after the typed text, drawn faint so the amount never changes width when it settles: the
 * whole "0.00" when empty, ".00" after "12", "0" after "12.5".
 */
export function ghostOf(draft: string, digits: number, symbols: { decimal: string }) {
  if (!draft) return digits ? `0${symbols.decimal}${"0".repeat(digits)}` : "0";
  if (!digits) return "";
  const fraction = draft.split(".")[1];
  return fraction === undefined ? symbols.decimal + "0".repeat(digits) : "0".repeat(Math.max(0, digits - fraction.length));
}

const significant = (ch: string, decimal: string) => /\d/.test(ch) || ch === decimal;

/** The caret index just after the `count`-th digit or decimal mark in `text`. */
export function positionAfter(text: string, count: number, decimal: string) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) if (significant(text[i] ?? "", decimal) && ++seen === count) return i + 1;
  return text.length;
}

/** How many digits and decimal marks sit before `caret` in `text`. */
export function significantBefore(text: string, caret: number, decimal: string) {
  let n = 0;
  for (let i = 0; i < Math.min(caret, text.length); i++) if (significant(text[i] ?? "", decimal) || text[i] === ".") n++;
  return n;
}

/**
 * Reads what the input holds into a draft, counting the digits and decimal before the caret so it can come back to the
 * same spot. Full-width digits (typed with a CJK keyboard) count as digits. Null when the text is refused: too many
 * fraction digits for the currency or too long an integer.
 */
export function sanitize(raw: string, caret: number, digits: number, symbols: { group: string; decimal: string }) {
  let out = "";
  let before = 0;
  let dot = false;
  for (let i = 0; i < raw.length; i++) {
    let ch = raw[i] ?? "";
    const code = ch.charCodeAt(0);
    if (code >= 0xff10 && code <= 0xff19) ch = String(code - 0xff10);
    let kept = "";
    if (/\d/.test(ch)) kept = ch;
    else if ((ch === symbols.decimal || (ch === "." && symbols.group !== ".") || ch === "\uff0e") && digits > 0 && !dot) {
      kept = ".";
      dot = true;
    }
    if (!kept) continue;
    out += kept;
    if (i < caret) before++;
  }
  const pieces = out.split(".");
  let whole = pieces[0] ?? "";
  const fraction = pieces[1];
  const stripped = whole.length - whole.replace(/^0+/, "").length;
  whole = whole.replace(/^0+/, "");
  let shift = -Math.min(stripped, before);
  if (fraction !== undefined && !whole) {
    whole = "0";
    shift += 1;
  }
  if (fraction === undefined && !whole && stripped) {
    whole = "0";
    shift += 1;
  }
  if (fraction !== undefined && fraction.length > digits) return null;
  if (whole.length > MAX_INTEGER_DIGITS) return null;
  return { draft: fraction !== undefined ? `${whole}.${fraction}` : whole, before: Math.max(0, before + shift) };
}

/**
 * Pasted text in any common shape ("$1,234.56", "1.234,56 €", "1234.5", "12 345,6"): a last separator followed by one
 * or two digits is the decimal, every other separator is grouping. Returns a draft with "." or null when it holds no
 * digit.
 */
export function parsePasted(text: string, digits: number) {
  const t = text.trim().replace(/[\uff10-\uff19]/g, (c) => String(c.charCodeAt(0) - 0xff10));
  const m = /[.,](\d{1,2})\s*\D*$/.exec(t);
  const whole = (m ? t.slice(0, m.index) : t).replace(/\D/g, "");
  // A currency without minor units keeps the whole part: "1,234.56" pasted as yen is 1234.
  const draft = m && digits ? `${whole || "0"}.${m[1]}` : whole;
  return /\d/.test(draft) ? draft : null;
}
