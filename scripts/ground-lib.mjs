/**
 * The colour a thing stands on (its ground), worked out from its own picture. Used by gen-thumbs.mjs, which measures the
 * pictures and records clips on their ground, and by gen-grounds.mjs, which checks content/grounds.json.
 *
 * An item keeps two small numbers per theme: a hue (0 to 359) and a vividness (0 to 1). src/app/site.css turns them into
 * the ground, ink and lines with the lightness fixed per theme, so contrast never depends on the item; `tileGround`
 * below is the same formula, for the clips. Change both together.
 */

import fs from "node:fs";
import path from "node:path";

/** Every listed item with its example numbers, from content/items: `Map<slug, number[]>` (not prose). */
export function listItems(repo) {
  const dir = path.join(repo, "content/items");
  const out = new Map();
  for (const slug of fs.readdirSync(dir).sort()) {
    const meta = path.join(dir, slug, "meta.ts");
    const examples = path.join(dir, slug, "examples");
    if (!fs.existsSync(meta) || !fs.existsSync(examples) || /^\s*section: "Docs"/m.test(fs.readFileSync(meta, "utf8"))) continue;
    const ns = fs.readdirSync(examples).flatMap((f) => (/^\d+-.*\.tsx$/.test(f) ? [parseInt(f, 10)] : [])).sort((a, b) => a - b);
    if (ns.length) out.set(slug, ns);
  }
  return out;
}

/** A picture is cut out when this share of it is the clear page; else it is shown whole. */
export const CUT_SHARE = 0.04;

/**
 * Runs in a page: up to three hues of an RGBA pixel array, strongest first, each `[share of the picture, hue, chroma]`.
 * A hue's strength is its area times its chroma; near-greys do not count.
 */
export function measureHues(px) {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const n = px.length / 4;
  const H = new Float32Array(n);
  const C = new Float32Array(n);
  const bins = new Float64Array(72);
  for (let i = 0; i < n; i++) {
    const r = lin(px[i * 4]);
    const g = lin(px[i * 4 + 1]);
    const b = lin(px[i * 4 + 2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    C[i] = Math.hypot(A, B);
    if (C[i] <= 0.035) continue;
    H[i] = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
    bins[Math.min(71, (H[i] / 5) | 0)] += C[i] ** 1.3;
  }
  const near = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const soft = [0.3, 0.6, 0.9, 1, 0.9, 0.6, 0.3];
  const sum = Array.from(bins, (_, i) => soft.reduce((t, k, j) => t + k * bins[(i + j - 3 + 72) % 72], 0));
  const out = [];
  while (out.length < 3) {
    const top = sum.indexOf(Math.max(...sum));
    if (!(sum[top] > 0)) break;
    const h0 = top * 5 + 2.5;
    let count = 0;
    let weight = 0;
    let x = 0;
    let y = 0;
    let cc = 0;
    for (let i = 0; i < n; i++) {
      if (C[i] <= 0.035 || near(H[i], h0) >= 22) continue;
      count++;
      weight += C[i];
      x += Math.cos((H[i] * Math.PI) / 180) * C[i];
      y += Math.sin((H[i] * Math.PI) / 180) * C[i];
      cc += C[i] * C[i];
    }
    if (count < 8) break;
    out.push([count / n, Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360) % 360, cc / weight]);
    for (let i = 0; i < 72; i++) if (near(i * 5 + 2.5, h0) < 40) sum[i] = 0;
  }
  return out;
}

/**
 * Hue and vividness from a picture's hues. Vividness grows with the logarithm of how much colour there is, and a muted
 * picture keeps a muted ground. A cut-out with a second colour far enough from its first stands on the second one, so
 * that it stands out: a blue present on the sand of its ribbon.
 */
export function groundOf(hues, cut) {
  const strength = ([share, , chroma]) => share * chroma;
  const list = hues.filter((h) => strength(h) > 2e-5);
  if (!list.length) return [0, 0];
  const v = Math.min(1, Math.max(0, (Math.log10(list.reduce((t, h) => t + strength(h), 0)) + 4.3) / 2.6));
  let at = list[0];
  let least = 0.3;
  const other = cut && list.slice(1).find((h) => Math.abs(((h[1] - at[1] + 540) % 360) - 180) >= 55 && strength(h) >= 0.05 * strength(at));
  if (other) [at, least] = [other, 0.8];
  return [at[1], Number(Math.min(v, Math.max(least, at[2] / 0.075)).toFixed(2))];
}

/** Relative luminance of an oklch colour, clipped to sRGB as a browser draws it. */
function luminance(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (v) => Math.min(1, Math.max(0, v));
  return 0.2126 * clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) + 0.7152 * clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) + 0.0722 * clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}

/** Lightness and chroma of a ground: the numbers of site.css (--site-tile-* and --site-live-*, --site-warm). */
const GROUND = {
  tile: { light: [0.955, -0.07, 0.068, 0.4, 0.28], dark: [0.215, 0.07, 0.036, -0.2, 0.35] },
  live: { light: [0.965, -0.005, 0.06, 0.4, 0.5] },
};
function ground([h, v], [l, dl, c, warm, cool]) {
  const near = (hue, floor) => Math.max(0, (Math.cos(((h - hue) * Math.PI) / 180) - floor) / (1 - floor));
  const yellow = near(95, 0.57);
  return [l + dl * v * (1 - 0.5 * yellow), c * v * (1 + warm * yellow) * (1 - cool * near(165, 0.5)), h];
}

/** The contrast of the kit's muted grey on a stage's light ground, which has to stay 4.5:1. */
export const stageContrast = (side) => (luminance(...ground(side, GROUND.live.light)) + 0.05) / (luminance(0.52, 0, 0) + 0.05);

/** The ground of a tile as a CSS colour: site.css's --site-ground. */
export function tileGround(side, theme) {
  const [l, c, h] = ground(side, GROUND.tile[theme]);
  return `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h})`;
}

/** content/grounds.json as text: one line an item, in order, so a change is one line in a diff. */
export const groundsText = (grounds) =>
  `{\n${Object.keys(grounds)
    .sort()
    .map((slug) => `${JSON.stringify(slug)}: ${JSON.stringify(grounds[slug])}`)
    .join(",\n")}\n}\n`;
