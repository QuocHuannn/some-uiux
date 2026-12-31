/* The one line: heights for a set of values, a smooth curve through them, and the point on it at any x. No React. */

/** Heights in px for `values` in a plot `height` tall, highest at `top` px, lowest at `height - bottom`. A flat row sits in the middle. */
export function heights(values: readonly number[], height: number, top: number, bottom: number): number[] {
  const lo = Math.min(...values);
  const span = Math.max(...values) - lo;
  const room = height - top - bottom;
  return values.map((v) => (span === 0 ? top + room / 2 : height - bottom - ((v - lo) / span) * room));
}

/** Slopes that never carry the curve past its own points. */
function slopes(ys: readonly number[], w: number): number[] {
  const n = ys.length;
  const m = ys.slice(1).map((y, i) => (y - ys[i]!) / w);
  const t = ys.map((_, i) => (i === 0 ? (m[0] ?? 0) : i === n - 1 ? (m[n - 2] ?? 0) : m[i - 1]! * m[i]! <= 0 ? 0 : (m[i - 1]! + m[i]!) / 2));
  m.forEach((mi, i) => {
    if (mi === 0) {
      t[i] = t[i + 1] = 0;
      return;
    }
    const [a, b] = [t[i]! / mi, t[i + 1]! / mi];
    const s = a * a + b * b;
    if (s <= 9) return;
    const k = 3 / Math.sqrt(s);
    t[i] = k * a * mi;
    t[i + 1] = k * b * mi;
  });
  return t;
}

const f = (n: number) => Math.round(n * 100) / 100;

/** The curve through `ys`, evenly spaced from `x0` to `x1`. One point is a level line. */
export function curve(ys: readonly number[], x0: number, x1: number): string {
  if (ys.length === 0) return "";
  if (ys.length === 1) return `M${f(x0)} ${f(ys[0]!)}L${f(x1)} ${f(ys[0]!)}`;
  const w = (x1 - x0) / (ys.length - 1);
  const t = slopes(ys, w);
  let d = `M${f(x0)} ${f(ys[0]!)}`;
  for (let i = 0; i < ys.length - 1; i++) {
    const x = x0 + i * w;
    d += `C${f(x + w / 3)} ${f(ys[i]! + (t[i]! * w) / 3)} ${f(x + (2 * w) / 3)} ${f(ys[i + 1]! - (t[i + 1]! * w) / 3)} ${f(x + w)} ${f(ys[i + 1]!)}`;
  }
  return d;
}

/** Height of that curve at place `at`, in points from the first (2.5 is halfway between the third and the fourth). */
export function curveAt(ys: readonly number[], at: number, x0: number, x1: number): number {
  if (ys.length < 2) return ys[0] ?? 0;
  const i = Math.min(ys.length - 2, Math.max(0, Math.floor(at)));
  const u = Math.min(1, Math.max(0, at - i));
  const w = (x1 - x0) / (ys.length - 1);
  const t = slopes(ys, w);
  const [a, b, c, d] = [ys[i]!, ys[i]! + (t[i]! * w) / 3, ys[i + 1]! - (t[i + 1]! * w) / 3, ys[i + 1]!];
  const v = 1 - u;
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
}
