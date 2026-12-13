// Pure helpers for NumberField: locale-aware parsing and formatting, step snapping. Exported for tests.

/** Digits after the point in `n`, so 0.1 + 0.2 lands on 0.3, not 0.30000000000000004. */
export function decimals(n: number) {
  if (!Number.isFinite(n)) return 0;
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return (s.split(".")[1] ?? "").length;
}

export function clamp(v: number, min = -Infinity, max = Infinity) {
  return Math.min(max, Math.max(min, v));
}

/**
 * The next value on the step grid that starts at `base` (min, or 0), one step up or down. A value between two grid
 * points goes to the nearer one in that direction first: 3.7 with step 1 goes up to 4 and down to 3.
 */
export function stepFrom(v: number, dir: 1 | -1, step: number, base = 0) {
  const k = (v - base) / step;
  const onGrid = Math.abs(k - Math.round(k)) < 1e-9;
  const n = onGrid ? Math.round(k) + dir : dir > 0 ? Math.ceil(k) : Math.floor(k);
  return Number((base + n * step).toFixed(Math.max(decimals(step), decimals(base))));
}

/** The nearest point on the step grid that starts at `base`. */
export function snapToStep(v: number, step: number, base = 0) {
  return Number((base + Math.round((v - base) / step) * step).toFixed(Math.max(decimals(step), decimals(base))));
}

/** The symbols a locale uses, read from Intl so they follow the browser exactly. */
export function separators(locale: string | undefined, options: Intl.NumberFormatOptions = {}) {
  const parts = new Intl.NumberFormat(locale, { ...options, useGrouping: true, minimumFractionDigits: 1, maximumFractionDigits: 1 }).formatToParts(-12345.6);
  const group = parts.find((p) => p.type === "group")?.value ?? ",";
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  return { group, decimal };
}

/** The ten digits a locale prints (Arabic-Indic in ar-EG, Devanagari in some hi locales), 0 to 9. */
export function localDigits(locale?: string) {
  const f = new Intl.NumberFormat(locale, { useGrouping: false });
  return Array.from({ length: 10 }, (_, d) => f.format(d)).join("");
}

/** Turns the locale's digits and full-width digits (typed with a CJK keyboard) into 0-9. */
function asciiDigits(text: string, locale?: string) {
  const local = localDigits(locale);
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const at = local.indexOf(ch);
    out += code >= 0xff10 && code <= 0xff19 ? String(code - 0xff10) : at >= 0 && ch.length === 1 && !/[0-9]/.test(ch) ? String(at) : ch;
  }
  return out;
}

const SPACES = /[\s\u00a0\u202f\u2009]/g;
const SPACE = /[\s\u00a0\u202f\u2009]/;
const MINUS = /[-\u2212\u2012\u2013]/;

/**
 * Reads what a person typed: "1,234.5", "1.234,5" (de), "$12", "12 %", "(40)" for a negative in accounting style.
 * Group separators and any currency, unit or percent text are ignored; percent style divides by 100.
 * Returns null for an empty field and NaN for text that holds no number.
 */
export function parseNumber(text: string, locale?: string, options: Intl.NumberFormatOptions = {}): number | null {
  const t = asciiDigits(text.trim(), locale);
  if (t === "") return null;
  const { group, decimal } = separators(locale, options);
  const negative = MINUS.test(t) || /^\(.*\)$/.test(t);
  let s = SPACE.test(group) ? t.replace(SPACES, "") : t.split(group).join("");
  s = s.split(decimal).join(".");
  s = s.replace(/[^0-9.]/g, "");
  // More than one point means the text was not a number in this locale.
  if (s === "" || s === "." || s.indexOf(".") !== s.lastIndexOf(".")) return NaN;
  let n = Number(s);
  if (Number.isNaN(n)) return NaN;
  if (negative) n = -n;
  if (options.style === "percent") n = Number((n / 100).toFixed(decimals(n) + 2));
  return n;
}

/** The text a value shows as. Null shows as an empty field. */
export function formatNumber(v: number | null, locale?: string, options: Intl.NumberFormatOptions = {}) {
  if (v === null || Number.isNaN(v)) return "";
  return new Intl.NumberFormat(locale, options).format(v);
}

/**
 * Rounds to what the format can show, so a typed 12.345 in a 2-digit currency field stores 12.35 instead of a value
 * the field never displays.
 */
export function roundToFormat(v: number, locale?: string, options: Intl.NumberFormatOptions = {}) {
  const max = new Intl.NumberFormat(locale, options).resolvedOptions().maximumFractionDigits ?? 20;
  const scale = options.style === "percent" ? 2 : 0;
  return Number(v.toFixed(Math.min(20, max + scale)));
}
