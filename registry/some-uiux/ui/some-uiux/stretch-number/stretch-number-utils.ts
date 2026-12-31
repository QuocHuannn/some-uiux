// The pure parts of Stretch Number: the step grid, a formatted number as glyphs, and reading what was typed. No React.

/** Digits after the point in `n` (1e-7 counts as 7). */
export function decimalsOf(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return (s.split(".")[1] ?? "").length;
}

/** The nearest step from `min`, between the limits. The upper limit can always be reached, on the grid or not. */
export function snap(n: number, min: number, max: number, step: number): number {
  if (!(n < max)) return max;
  if (!(n > min)) return min;
  const places = Math.min(12, Math.max(decimalsOf(step), decimalsOf(min)));
  const on = Number((min + Math.round((n - min) / step) * step).toFixed(places));
  return Math.min(max, Math.max(min, on));
}

export interface Glyph {
  /** Stays the same while the number changes: the place of a digit counted from the decimal point. */
  key: string;
  kind: "digit" | "minus" | "point" | "comma" | "quote" | "space";
  digit: number;
}
export interface Drawn {
  glyphs: Glyph[];
  /** What stands before and behind the digits: a currency, a unit, a percent sign. */
  before: string;
  after: string;
  text: string;
}

/** The digits are drawn here, and only the ten Latin ones are, whatever the locale. */
export function makeFormat(locale: string, format: Intl.NumberFormatOptions | undefined, step: number, min: number): Intl.NumberFormat {
  const places = Math.min(12, Math.max(decimalsOf(step), decimalsOf(min)));
  const digits = Math.max(0, format?.style === "percent" ? places - 2 : places);
  const own = format?.minimumFractionDigits !== undefined || format?.maximumFractionDigits !== undefined;
  return new Intl.NumberFormat(locale, { ...(own ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }), ...format, numberingSystem: "latn" });
}

export function drawNumber(f: Intl.NumberFormat, value: number): Drawn {
  const parts = f.formatToParts(value === 0 ? 0 : value);
  const whole = parts.filter((p) => p.type === "integer").reduce((n, p) => n + p.value.length, 0);
  const glyphs: Glyph[] = [];
  let before = "";
  let after = "";
  let place = whole;
  let fraction = 0;
  let started = false;
  for (const { type, value: text } of parts) {
    if (type === "integer") {
      started = true;
      for (const c of text) glyphs.push({ key: `i${--place}`, kind: "digit", digit: Number(c) });
    } else if (type === "fraction") for (const c of text) glyphs.push({ key: `f${fraction++}`, kind: "digit", digit: Number(c) });
    else if (type === "group") glyphs.push({ key: `g${place}`, kind: /[.]/.test(text) ? "point" : /[,،٬]/.test(text) ? "comma" : /['’]/.test(text) ? "quote" : "space", digit: 0 });
    else if (type === "decimal") glyphs.push({ key: "dot", kind: /[,٫]/.test(text) ? "comma" : "point", digit: 0 });
    else if (type === "minusSign") glyphs.push({ key: "minus", kind: "minus", digit: 0 });
    else if (started) after += text;
    else before += text;
  }
  const clean = (s: string) => s.replace(/[\u200e\u200f\u061c]/g, "").trim();
  return { glyphs, before: clean(before), after: clean(after), text: f.format(value === 0 ? 0 : value) };
}

/** What somebody typed, in the way of the locale: "1,250.5", "1.250,5", "1 250", "€ 40", "25 %". Null when it is no number. */
export function readNumber(typed: string, f: Intl.NumberFormat): number | null {
  const parts = f.formatToParts(-12345.6);
  const group = new Intl.NumberFormat(f.resolvedOptions().locale, { useGrouping: true, numberingSystem: "latn" }).formatToParts(1234567).find((p) => p.type === "group")?.value ?? ",";
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? (group === "." ? "," : ".");
  let s = typed.normalize("NFKC").replace(/[−–]/g, "-").replace(/[^\d.,'’\-]/g, "");
  const other = group === "." || group === "," ? group : null;
  // "4,5" where a comma groups thousands is still four and a half: a group has three digits.
  if (other && new RegExp(`^-?\\d*\\${other}(?!\\d{3}(\\D|$))\\d+$`).test(s)) s = s.replace(other, "#");
  else if (other) s = s.split(other).join("");
  s = s.replace(/['’]/g, "").split(decimal === "," || decimal === "." ? decimal : ".").join("#");
  if ((s.match(/#/g)?.length ?? 0) > 1) return null;
  s = s.replace("#", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return f.resolvedOptions().style === "percent" ? Number((n / 100).toPrecision(12)) : n;
}
