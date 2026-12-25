/** Units a duration field can show, largest first. Values are milliseconds. */
export type DurationUnit = "w" | "d" | "h" | "m" | "s" | "ms";

/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/duration-input-utils.ts @e12e427: unit table, decompose and compose, segment ranges, ISO 8601 and shorthand reading. Rewritten: strict parsing with reasons (negative, repeated units, months and years, clock notation), spelled-out readback. */

export const UNIT_ORDER: DurationUnit[] = ["w", "d", "h", "m", "s", "ms"];
export const UNIT_MS: Record<DurationUnit, number> = { w: 604_800_000, d: 86_400_000, h: 3_600_000, m: 60_000, s: 1000, ms: 1 };
export const UNIT_NAMES: Record<DurationUnit, [string, string]> = {
  w: ["week", "weeks"],
  d: ["day", "days"],
  h: ["hour", "hours"],
  m: ["minute", "minutes"],
  s: ["second", "seconds"],
  ms: ["millisecond", "milliseconds"],
};

const ALIASES: Record<string, DurationUnit> = {
  w: "w", wk: "w", wks: "w", week: "w", weeks: "w",
  d: "d", day: "d", days: "d",
  h: "h", hr: "h", hrs: "h", hour: "h", hours: "h",
  m: "m", min: "m", mins: "m", minute: "m", minutes: "m",
  s: "s", sec: "s", secs: "s", second: "s", seconds: "s",
  ms: "ms", msec: "ms", millis: "ms", millisecond: "ms", milliseconds: "ms",
};

/** The units in largest-first order, without repeats. */
export function sortUnits(units: readonly DurationUnit[]): DurationUnit[] {
  return UNIT_ORDER.filter((u) => units.includes(u));
}

/** Splits ms over `units` (largest first): the largest takes any overflow, the smallest the rounded rest. */
export function decompose(ms: number, units: readonly DurationUnit[]): Record<DurationUnit, number> {
  const sorted = sortUnits(units);
  const out = { w: 0, d: 0, h: 0, m: 0, s: 0, ms: 0 };
  let rest = Math.round(Math.max(0, ms) / UNIT_MS[sorted[sorted.length - 1]!]) * UNIT_MS[sorted[sorted.length - 1]!];
  for (const u of sorted) {
    out[u] = Math.floor(rest / UNIT_MS[u]);
    rest -= out[u] * UNIT_MS[u];
  }
  return out;
}

/** Sum of parts in ms. */
export function compose(parts: Partial<Record<DurationUnit, number>>): number {
  let total = 0;
  for (const u of UNIT_ORDER) total += Math.max(0, parts[u] ?? 0) * UNIT_MS[u];
  return total;
}

/** The largest value a segment can show: unbounded (9999) for the first unit, else one less than its parent holds. */
export function segmentMax(unit: DurationUnit, units: readonly DurationUnit[]): number {
  const sorted = sortUnits(units);
  const i = sorted.indexOf(unit);
  if (i <= 0) return 9999;
  return UNIT_MS[sorted[i - 1]!] / UNIT_MS[unit] - 1;
}

/** The ms rounded to what the smallest shown unit can express. */
export function roundTo(ms: number, units: readonly DurationUnit[]): number {
  const step = UNIT_MS[sortUnits(units).at(-1)!];
  return Math.round(ms / step) * step;
}

/** "1h 30m"; "0m" for zero (the smallest unit). */
export function formatDuration(ms: number, units: readonly DurationUnit[] = ["h", "m"]): string {
  const sorted = sortUnits(units);
  const parts = decompose(ms, sorted);
  const shown = sorted.filter((u) => parts[u] > 0);
  return shown.length ? shown.map((u) => `${parts[u]}${u}`).join(" ") : `0${sorted.at(-1)}`;
}

/** "1 hour 30 minutes"; "0 minutes" for zero. */
export function spellDuration(ms: number, units: readonly DurationUnit[] = ["h", "m"]): string {
  const sorted = sortUnits(units);
  const parts = decompose(ms, sorted);
  const word = (u: DurationUnit, n: number) => `${n.toLocaleString("en-US")} ${UNIT_NAMES[u][n === 1 ? 0 : 1]}`;
  const shown = sorted.filter((u) => parts[u] > 0);
  if (!shown.length) return word(sorted.at(-1)!, 0);
  return shown.map((u) => word(u, parts[u])).join(" ");
}

/** ISO 8601 duration: "PT1H30M", "P2DT4H", "PT0S". Weeks are written as days so the parts can be combined. */
export function toIsoDuration(ms: number): string {
  const p = decompose(ms, ["d", "h", "m", "s", "ms"]);
  const secs = p.s + p.ms / 1000;
  const time = `${p.h ? `${p.h}H` : ""}${p.m ? `${p.m}M` : ""}${secs ? `${Number(secs.toFixed(3))}S` : ""}`;
  if (!p.d && !time) return "PT0S";
  return `P${p.d ? `${p.d}D` : ""}${time ? `T${time}` : ""}`;
}

export type DurationParse = { ok: true; ms: number } | { ok: false; message: string };

// "1,234" is a thousands group (the spelled readback writes 1,234 hours); "1,5" and "0,125" are decimal commas.
const GROUPED = String.raw`[1-9]\d{0,2}(?:,\d{3})+`;
const NUM = String.raw`(?:${GROUPED}(?![\d.,])|\d+(?:[.,]\d+)?)`;
const GROUPED_ONLY = new RegExp(`^${GROUPED}$`);
const num = (t: string) => Number(GROUPED_ONLY.test(t) ? t.replace(/,/g, "") : t.replace(",", "."));

/**
 * Reads what people type or paste for a duration: "1h30m", "1h 30m", "1.5h", "90m", "2 days 3 hours", "1:30" (h:mm),
 * "1:30:15" (h:mm:ss), "PT1H30M" and "P1DT2H". A bare number counts in `bareUnit`. A comma before exactly three digits
 * groups thousands (1,234h); any other comma is a decimal point (1,5h). Every refusal says why.
 */
export function parseDuration(text: string, bareUnit: DurationUnit = "m"): DurationParse {
  const r = readDuration(text, bareUnit);
  return r.ok && !(r.ms <= Number.MAX_SAFE_INTEGER) ? { ok: false, message: "That is longer than a duration can hold." } : r;
}

function readDuration(text: string, bareUnit: DurationUnit): DurationParse {
  const t = text.trim().toLowerCase();
  if (!t) return { ok: false, message: "Type a duration, like 1h 30m, 90m or 1:30." };
  if (/^-/.test(t) || /\s-\s*\d/.test(t)) return { ok: false, message: "A duration can't be negative." };

  if (t.startsWith("p")) {
    const iso = new RegExp(`^p(?:(${NUM})y)?(?:(${NUM})m)?(?:(${NUM})w)?(?:(${NUM})d)?(?:t(?:(${NUM})h)?(?:(${NUM})m)?(?:(${NUM})s)?)?$`).exec(t);
    if (!iso || iso.slice(1).every((g) => g === undefined)) return { ok: false, message: `“${text.trim()}” isn't an ISO 8601 duration; it looks like PT1H30M or P2DT4H.` };
    if (iso[1] || iso[2]) return { ok: false, message: "Years and months vary in length, so they can't be a fixed duration: use weeks or days (PT1M is one minute, P1M one month)." };
    const [, , , w, d, h, m, s] = iso;
    return { ok: true, ms: Math.round(num(w ?? "0") * UNIT_MS.w + num(d ?? "0") * UNIT_MS.d + num(h ?? "0") * UNIT_MS.h + num(m ?? "0") * UNIT_MS.m + num(s ?? "0") * UNIT_MS.s) };
  }

  const clock = /^(\d+):([0-5]\d)(?::([0-5]\d)(?:[.,](\d{1,3}))?)?$/.exec(t);
  if (clock) {
    const [, h, m, s, frac] = clock;
    return { ok: true, ms: Number(h) * UNIT_MS.h + Number(m) * UNIT_MS.m + Number(s ?? 0) * UNIT_MS.s + (frac ? Number(frac.padEnd(3, "0")) : 0) };
  }
  if (/^\d+:\d+/.test(t)) return { ok: false, message: `“${text.trim()}”: minutes and seconds after a colon run 00–59.` };

  if (new RegExp(`^${NUM}$`).test(t)) return { ok: true, ms: Math.round(num(t) * UNIT_MS[bareUnit]) };

  const token = new RegExp(`(${NUM})\\s*([a-z]+)`, "g");
  let total = 0;
  const seen = new Set<DurationUnit>();
  for (let m = token.exec(t); m; m = token.exec(t)) {
    const unitText = m[2]!;
    if (unitText === "y" || unitText.startsWith("year") || unitText === "mo" || unitText.startsWith("month")) return { ok: false, message: "Years and months vary in length, so they can't be a fixed duration: use weeks or days." };
    // Own keys only: "constructor" must not find Object's.
    const unit = Object.hasOwn(ALIASES, unitText) ? ALIASES[unitText] : undefined;
    if (!unit) return { ok: false, message: `“${unitText}” isn't a unit: use w, d, h, m, s or ms (or words like hours).` };
    if (seen.has(unit)) return { ok: false, message: `${UNIT_NAMES[unit][1][0]!.toUpperCase()}${UNIT_NAMES[unit][1].slice(1)} appear twice in “${text.trim()}”.` };
    seen.add(unit);
    total += num(m[1]!) * UNIT_MS[unit];
  }
  const leftover = t.replace(token, "").replace(/[\s,]+|and/g, "");
  if (!seen.size || leftover) return { ok: false, message: `“${text.trim()}” isn't a duration: try 1h 30m, 90m, 1:30 or PT1H30M.` };
  return { ok: true, ms: Math.round(total) };
}
