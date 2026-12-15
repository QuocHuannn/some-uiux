// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/scrub-input/scrub-input.tsx via https://uiarc.dev/r/scrub-input.json (fetched 2026-12-15).
// Pure parts of Scrub Input: the arithmetic parser, rounding, the step grid and the rubber band. No React. Exported for tests.

/** Digits after the point in `n` (1e-7 counts as 7). */
export function decimalsOf(n: number) {
  if (!Number.isFinite(n)) return 0;
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return (s.split(".")[1] ?? "").length;
}

export function roundTo(n: number, places: number) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

/** The text a value shows as: rounded to `places`, no trailing zeros, never "-0". */
export function formatScrub(n: number, places: number) {
  return String(roundTo(n, places)).replace(/^-0$/, "0");
}

/** Clamps to [min, max], or with `wrap` (both limits finite) wraps around, the way an angle does: 370° is 10°. */
export function constrain(n: number, { min, max, places, wrap }: { min: number; max: number; places: number; wrap: boolean }) {
  const r = roundTo(n, places);
  if (wrap && Number.isFinite(min) && Number.isFinite(max) && max > min) {
    const span = max - min;
    return roundTo((((r - min) % span) + span) % span + min, places);
  }
  return Math.min(max, Math.max(min, r));
}

/**
 * One arrow step from `base`. A coarse step lands on the coarse grid, so 13 with Shift goes to 20, not 23, and back
 * down to 10; a plain or fine step adds its amount.
 */
export function stepValue(base: number, dir: 1 | -1, amount: number, coarse: boolean) {
  if (!coarse) return base + dir * amount;
  const k = dir > 0 ? Math.floor(base / amount + 1e-9) + 1 : Math.ceil(base / amount - 1e-9) - 1;
  return k * amount;
}

/** Pixels the field strains past a limit, at most `limit`: each extra pixel of drag gives less. */
export const rubber = (distance: number, limit = 12) => Math.sign(distance) * (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) * limit;

export type ScrubParsed = { value: number; unit?: string } | null;

/**
 * Evaluates `+ - * /` and parentheses over numbers that may carry a unit from `units` ("50%", "12px*2", "(100-24)/2").
 * A comma reads as a decimal point, `×`/`x` between numbers as times, `÷` as divide. Returns null for anything else,
 * an unknown unit, or a result that is not finite (division by zero).
 */
export function evaluateScrubExpression(text: string, units: readonly string[]): ScrubParsed {
  // NFKC turns full-width digits and signs from a CJK keyboard (１２０＋１) into ASCII.
  const source = text
    .normalize("NFKC")
    .trim()
    .replace(/,/g, ".")
    .replace(/[×x](?=\s*[\d(.])/gi, "*")
    .replace(/÷/g, "/")
    .replace(/[−–]/g, "-");
  if (!source) return null;
  const tokens = source.match(/\d*\.?\d+(?:e[+-]?\d+)?|[a-z%°]+|[-+*/()]|\S/gi);
  if (!tokens) return null;
  const known = units.map((u) => u.toLowerCase());
  let i = 0;
  let unit: string | undefined;
  let bad = false;
  const peek = () => tokens[i];

  function primary(): number {
    const t = tokens![i++];
    if (t === "(") {
      const inner = sum();
      if (tokens![i++] !== ")") bad = true;
      return inner;
    }
    if (t === "-") return -primary();
    if (t === "+") return primary();
    if (t === undefined || !/^\d*\.?\d+/.test(t)) {
      bad = true;
      return 0;
    }
    const n = Number(t);
    const next = peek();
    if (next && /^[a-z%°]+$/i.test(next)) {
      i++;
      const word = next.toLowerCase();
      const alias = word === "°" ? "deg" : word === "deg" ? "°" : word;
      const at = known.includes(word) ? known.indexOf(word) : known.indexOf(alias);
      if (at < 0) bad = true;
      else unit = units[at];
    }
    return n;
  }
  function product(): number {
    let left = primary();
    while (peek() === "*" || peek() === "/") {
      const op = tokens![i++];
      const right = primary();
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }
  function sum(): number {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const op = tokens![i++];
      const right = product();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  const value = sum();
  if (bad || i !== tokens.length || !Number.isFinite(value)) return null;
  return { value, unit };
}

/** How a unit reads aloud after the number. */
export function spokenUnit(unit: string) {
  if (unit === "%") return "percent";
  if (unit === "deg" || unit === "°") return "degrees";
  return unit;
}
