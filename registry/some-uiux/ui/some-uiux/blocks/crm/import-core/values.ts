import type { DateOrder, PhoneFix } from "./types";

/**
 * import-core / values: reading single values the way a person would. Emails, phone numbers (with the Vietnamese rules
 * a spreadsheet needs) and dates (and the day/month question).
 */

/** Lowercase, no accents, no punctuation: "Họ và tên" and "ho va ten" are the same. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

/** Folded, with every run of other characters as one space: for matching names and headers. */
export const words = (s: string) => fold(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/* ── Email ── */

const EMAIL = /^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]{2,}$/;
export const isEmail = (s: string) => EMAIL.test(s.trim());

/* ── Phone ── */

export interface PhoneResult {
  valid: boolean;
  /** How the number is shown and saved: "0913 572 468" for Vietnam, the cleaned text elsewhere. */
  display: string;
  /** "+84913572468". Empty when the number is not valid. */
  e164: string;
  /** What had to be repaired to read it. */
  fixes: PhoneFix[];
}

/** The mobile prefixes of before 2018 and what they became: 0162 3xx xxxx is now 032 3xx xxxx. */
const NEW_PREFIX: Record<string, string> = {
  "0120": "070", "0121": "079", "0122": "077", "0126": "076", "0128": "078",
  "0123": "083", "0124": "084", "0125": "085", "0127": "081", "0129": "082",
  "0162": "032", "0163": "033", "0164": "034", "0165": "035", "0166": "036", "0167": "037", "0168": "038", "0169": "039",
  "0186": "056", "0188": "058", "0199": "059",
};

export const PHONE_FIX_LABELS: Record<string, Record<PhoneFix, string>> = {
  VN: { "no-plus": "had 84 without +", zero: "got their 0 back", prefix: "moved to the new prefix" },
};

/** "had 84 without +": what a phone fix says, for the country the numbers are read in. */
export function phoneFixLabel(fix: PhoneFix, country?: string): string {
  return (PHONE_FIX_LABELS[(country ?? "").toUpperCase()] ?? PHONE_FIX_LABELS.VN)[fix];
}

function vietnamese(raw: string): PhoneResult {
  const none: PhoneResult = { valid: false, display: raw.trim(), e164: "", fixes: [] };
  const text = raw.trim();
  if (/[^\d\s.\-()+/]/.test(text)) return none;
  let plus = text.startsWith("+");
  let digits = text.replace(/\D/g, "");
  if (digits.startsWith("00") && !plus) {
    digits = digits.slice(2);
    plus = true;
  }
  const fixes: PhoneFix[] = [];
  let national: string;
  if (plus) {
    if (!digits.startsWith("84")) return none;
    national = "0" + digits.slice(2).replace(/^0/, "");
  } else if (digits.startsWith("84") && (digits.length === 11 || digits.length === 12)) {
    national = "0" + digits.slice(2);
    fixes.push("no-plus", "zero");
  } else if (digits.startsWith("0")) {
    national = digits;
  } else if (/^[35789]\d{8}$/.test(digits) || /^2\d{8,9}$/.test(digits)) {
    // A spreadsheet drops the leading 0 of a number it takes for a quantity.
    national = "0" + digits;
    fixes.push("zero");
  } else {
    return none;
  }
  const renamed = NEW_PREFIX[national.slice(0, 4)];
  if (national.length === 11 && renamed) {
    national = renamed + national.slice(4);
    fixes.push("prefix");
  }
  const mobile = /^0\d{9}$/.test(national);
  const landline = /^02\d{9}$/.test(national);
  if (!mobile && !landline) return none;
  const display = mobile ? `${national.slice(0, 4)} ${national.slice(4, 7)} ${national.slice(7)}` : `${national.slice(0, 3)} ${national.slice(3, 7)} ${national.slice(7)}`;
  return { valid: true, display, e164: `+84${national.slice(1)}`, fixes };
}

/** Read a phone number. Country "VN" repairs and formats Vietnamese numbers; any other reads digits as they are (7 to 15 of them). */
export function normalizePhone(raw: string, country?: string): PhoneResult {
  if ((country ?? "").toUpperCase() === "VN") return vietnamese(raw);
  const text = raw.trim().replace(/\s+/g, " ");
  const digits = text.replace(/\D/g, "");
  const ok = !/[^\d\s.\-()+/]/.test(text) && digits.length >= 7 && digits.length <= 15;
  return { valid: ok, display: text, e164: ok ? (text.startsWith("+") ? "+" : "") + digits : "", fixes: [] };
}

/** Whether a value reads as a phone number, for guessing a column. Dates and codes with letters do not. */
export function looksLikePhone(raw: string): boolean {
  const text = raw.trim();
  if (!/^\+?[\d\s.\-()/]{7,}$/.test(text)) return false;
  const digits = text.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15 && dateShape(text) === "invalid";
}

/** The digits two phone numbers share when they are the same line: the last nine. */
export const phoneKey = (display: string) => display.replace(/\D/g, "").slice(-9);

/* ── Date ── */

export interface ParsedDate {
  y: number;
  m: number;
  d: number;
}

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const real = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);

const YMD = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/;
const ABY = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:[ T].*)?$/;

/** The kind of date a text is: "iso" (year first), "dmy" or "mdy" (only one way to read it), "either" (both ways, different dates), "same" (both ways, same date), "invalid". */
export function dateShape(raw: string): "iso" | "dmy" | "mdy" | "either" | "same" | "invalid" {
  const text = raw.trim();
  const iso = YMD.exec(text);
  if (iso) return real(+iso[1], +iso[2], +iso[3]) ? "iso" : "invalid";
  const m = ABY.exec(text);
  if (!m) return "invalid";
  const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const a = +m[1];
  const b = +m[2];
  const dmy = real(y, b, a);
  const mdy = real(y, a, b);
  if (dmy && mdy) return a === b ? "same" : "either";
  if (dmy) return "dmy";
  if (mdy) return "mdy";
  return "invalid";
}

/** Read a date. A year-first date ignores `order`; "01/02/2026" is 1 February with "dmy" and 2 January with "mdy". */
export function parseDate(raw: string, order: DateOrder): ParsedDate | null {
  const text = raw.trim();
  const iso = YMD.exec(text);
  if (iso) return real(+iso[1], +iso[2], +iso[3]) ? { y: +iso[1], m: +iso[2], d: +iso[3] } : null;
  const m = ABY.exec(text);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const [d, mo] = order === "dmy" ? [+m[1], +m[2]] : [+m[2], +m[1]];
  return real(y, mo, d) ? { y, m: mo, d } : null;
}

const pad = (n: number) => String(n).padStart(2, "0");
/** "2026-11-01". */
export const isoDate = (p: ParsedDate) => `${p.y}-${pad(p.m)}-${pad(p.d)}`;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "1 January 2026". */
export const longDate = (p: ParsedDate) => `${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
