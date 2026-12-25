/** @registry part-of="streamgraph" */
/** Pure geometry for Streamgraph: the shared sample grid, the stack order and the wiggle baseline. No React. */

/** Samples across the plot: every layer is resampled onto the same grid, so datasets of any length morph into each other. */
export const SAMPLES = 161;

export type StreamOffset = "wiggle" | "silhouette" | "zero";

// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/streamgraph/streamgraph.tsx via https://uiarc.dev/r/streamgraph.json (fetched 2026-12-15).

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The first layer runs through the middle of the stream and the rest alternate above and below it; a flat baseline stacks them in order. */
export function stackOrder(count: number, mode: StreamOffset): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  if (mode === "zero") return order;
  return order.reduce<number[]>((list, i) => (i === 0 ? [0] : i % 2 ? [...list, i] : [i, ...list]), []);
}

/** Values resampled onto the shared grid with monotone cubic tangents, so curves never swing past the data or below zero. */
export function resample(raw: number[]): number[] {
  const values = raw.map((v) => (Number.isFinite(v) ? Math.max(0, v) : 0));
  const out = new Array<number>(SAMPLES);
  if (!values.length) return out.fill(0);
  if (values.length === 1) return out.fill(values[0]!);
  const last = values.length - 1;
  const slopes = values.slice(1).map((v, i) => v - values[i]!);
  const tangents = values.map((_, i) =>
    i === 0 || i === last ? 0 : (Math.sign(slopes[i - 1]!) + Math.sign(slopes[i]!)) * Math.min(Math.abs(slopes[i - 1]!), Math.abs(slopes[i]!), Math.abs(slopes[i - 1]! + slopes[i]!) / 4) || 0,
  );
  if (last > 1) {
    tangents[0] = (3 * slopes[0]! - tangents[1]!) / 2;
    tangents[last] = (3 * slopes[last - 1]! - tangents[last - 1]!) / 2;
  } else tangents[0] = tangents[1] = slopes[0]!;
  for (let k = 0; k < SAMPLES; k++) {
    const at = (k / (SAMPLES - 1)) * last;
    const seg = Math.min(last - 1, Math.floor(at));
    const t = at - seg;
    const t2 = t * t;
    const t3 = t2 * t;
    const a = values[seg]!;
    const b = values[seg + 1]!;
    const v = (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * tangents[seg]! + (3 * t2 - 2 * t3) * b + (t3 - t2) * tangents[seg + 1]!;
    out[k] = clamp(v, Math.min(a, b), Math.max(a, b));
  }
  return out;
}

/** The baseline under the stack. Wiggle minimises layer slopes (Byron and Wattenberg), then loses its linear drift so the stream stays level. */
export function baseline(layers: number[][], mode: StreamOffset): number[] {
  const g = new Array<number>(SAMPLES).fill(0);
  if (mode === "zero" || !layers.length) return g;
  const totals = g.map((_, j) => layers.reduce((sum, l) => sum + l[j]!, 0));
  if (mode === "silhouette") return totals.map((t) => -t / 2);
  for (let j = 1; j < SAMPLES; j++) {
    let s1 = 0;
    let s2 = 0;
    let below = 0;
    for (const l of layers) {
      const change = l[j]! - l[j - 1]!;
      s1 += l[j]!;
      s2 += (below + change / 2) * l[j]!;
      below += change;
    }
    g[j] = g[j - 1]! - (s1 ? s2 / s1 : 0);
  }
  // A least-squares line through the centre of the stream, subtracted so the stream never tilts off the plot.
  const centres = g.map((v, j) => v + totals[j]! / 2);
  const mx = (SAMPLES - 1) / 2;
  const my = centres.reduce((s, v) => s + v, 0) / SAMPLES;
  let num = 0;
  let den = 0;
  centres.forEach((v, j) => {
    num += (j - mx) * (v - my);
    den += (j - mx) ** 2;
  });
  const slope = den ? num / den : 0;
  return g.map((v, j) => v - (my + slope * (j - mx)));
}

/** Indexes of the axis labels that fit: at most one per `every` px, counted back from the latest labelled point. */
export function axisPicks(labelled: boolean[], width: number, every = 72): number[] {
  const at = labelled.flatMap((on, i) => (on ? [i] : []));
  if (!width || !at.length) return [];
  const stride = Math.ceil(at.length / Math.max(2, Math.floor(width / every)));
  return at.reverse().filter((_, rank) => rank % stride === 0).reverse();
}
