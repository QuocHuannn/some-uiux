#!/usr/bin/env node
/**
 * Which part of an item's picture its tile shows. A picture is 720px of page; a tile is about 370px wide, so a form in
 * the middle of an empty page would be a stamp with text nobody can read. This looks at every light picture, finds what is
 * drawn in it and picks a 16:10 window around it: all of it when that stays readable, else the part with the most in it,
 * from its top left. Written to content/crops.json as `[x, y, width]` in thousandths of the picture; an item without a
 * line shows its whole picture.
 *
 *   node scripts/gen-crops.mjs [--thumbs public/thumbs] [--only slug,slug]
 *
 * The pictures themselves do not change. An item whose window is wrong to the eye gets a line in content/crops-by-hand.json:
 * a width in CSS px to aim at ("whole" for all of it), or `[x, y, width]` in CSS px of the picture.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { listItems } from "./ground-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "content/crops.json");
const { values: opt } = parseArgs({ options: { thumbs: { type: "string", default: "public/thumbs" }, only: { type: "string" } } });
const THUMBS = path.resolve(ROOT, opt.thumbs);
const grounds = JSON.parse(fs.readFileSync(path.join(ROOT, "content/grounds.json"), "utf8"));
const byHand = JSON.parse(fs.readFileSync(path.join(ROOT, "content/crops-by-hand.json"), "utf8"));
const crops = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
const items = listItems(ROOT);
const only = opt.only?.split(",");

/** A window is at least MIN wide (a small control is not blown up past its real size) and aims at no more than READABLE: 13px type is 11px then in a tile of 373px. */
const MIN = 350;
const READABLE = 430;
/** A thing up to this wide is shown over its whole width, however tall it is: a card cut at its side looks broken. */
const WIDE = 575;
const PAD = 18;
/** Where the shape says more than the words: a chart, a section of a page, a drawing, a headline over the whole width. */
const SHAPES = { "Analytics & Maps": 560, Marketing: 620, Illustrations: 620, "Text Animation": 620, Backgrounds: 720 };

const categoryOf = (slug) => fs.readFileSync(path.join(ROOT, `content/items/${slug}/meta.ts`), "utf8").match(/^\s*category: "([^"]*)"/m)?.[1];

/** In the page: what is drawn, as a box, and how much there is to see at each point of a 360 x 225 grid. */
async function look(webp, type) {
  const img = new Image();
  img.src = `data:image/${type};base64,${webp}`;
  await img.decode();
  const [W, H] = [360, 225];
  const ctx = new OffscreenCanvas(W, H).getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const at = (x, y) => (y * W + x) * 4;
  // The page shows through a cut picture; a whole one is compared with its corner.
  const corner = [0, 1, 2].map((i) => d[i]);
  const drawn = (i) => (type === "webp" ? d[i + 3] > 12 : Math.abs(d[i] - corner[0]) + Math.abs(d[i + 1] - corner[1]) + Math.abs(d[i + 2] - corner[2]) > 14);
  const light = (i) => (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) * (d[i + 3] / 255) + 240 * (1 - d[i + 3] / 255);
  let box = [W, H, 0, 0];
  const ink = new Array(W * H).fill(0);
  const rows = new Array(H).fill(0);
  const cols = new Array(W).fill(0);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (drawn(at(x, y))) {
        rows[y]++;
        cols[x]++;
      }
      if (x && y) ink[y * W + x] = Math.round(Math.min(60, Math.abs(light(at(x, y)) - light(at(x - 1, y))) + Math.abs(light(at(x, y)) - light(at(x, y - 1)))));
    }
  // A speck or a soft shadow does not count as drawn.
  const first = (a) => a.findIndex((n) => n > 1);
  const last = (a) => a.length - 1 - [...a].reverse().findIndex((n) => n > 1);
  if (rows.some((n) => n > 1)) box = [first(cols), first(rows), last(cols) + 1, last(rows) + 1];
  return { box: box.map((v, i) => v / (i % 2 ? H : W)), ink: String.fromCharCode(...ink.slice(0, 40500)) + String.fromCharCode(...ink.slice(40500)) };
}

const round = (v) => Math.round(v * 1000);

/** Sums over any rectangle of the 360 x 225 grid in one step. */
function summed(ink) {
  const t = new Float64Array(361 * 226);
  for (let y = 0; y < 225; y++) for (let x = 0; x < 360; x++) t[(y + 1) * 361 + x + 1] = ink.charCodeAt(y * 360 + x) + t[y * 361 + x + 1] + t[(y + 1) * 361 + x] - t[y * 361 + x];
  const clamp = (v, most) => Math.max(0, Math.min(most, Math.round(v)));
  return (x0, y0, x1, y1) => {
    const [a, b, c, d] = [clamp(x0, 360), clamp(y0, 225), clamp(x1, 360), clamp(y1, 225)];
    return t[d * 361 + c] - t[b * 361 + c] - t[d * 361 + a] + t[b * 361 + a];
  };
}

function windowOf(slug, { box, ink }, [, , w, h], cut) {
  const hand = byHand[slug];
  if (Array.isArray(hand)) return [hand[0] / w, hand[1] / h, hand[2] / w].map(round);
  if (hand === "whole") return undefined;
  const [x0, y0, x1, y1] = [box[0] * w, box[1] * h, box[2] * w, box[3] * h];
  const [bw, bh] = [x1 - x0 + 2 * PAD, y1 - y0 + 2 * PAD];
  // A low, wide thing (one row of a list, a search field) has its point at both ends.
  const aim = typeof hand === "number" ? hand : bh < bw * 0.17 ? 620 : (SHAPES[categoryOf(slug)] ?? READABLE);
  // What runs to the picture's edge was cut there: the window may not show what is past it.
  const open = { l: cut && box[0] > 0.004, t: cut && box[1] > 0.006, r: cut && box[2] < 0.996, b: cut && box[3] < 0.994 };
  const most = Math.min(open.l || open.r ? Infinity : w, open.t || open.b ? Infinity : h / 0.625);
  const inside = (v, size, room, before, after) => {
    const to = after ? v : Math.min(room - size, v);
    return before ? to : Math.max(0, to);
  };
  const whole = Math.min(most, Math.max(MIN, bw, bh / 0.625));
  let best = [inside((x0 + x1 - whole) / 2, whole, w, open.l, open.r), inside((y0 + y1 - whole * 0.625) / 2, whole * 0.625, h, open.t, open.b), whole];
  // A little over the aim: all of it is worth more than the last bit of size.
  if (whole > aim * 1.08) {
    const sum = summed(ink);
    const scale = 360 / w;
    const at = (x, y, x2, y2) => sum(x * scale, y * scale, x2 * scale, y2 * scale);
    const all = at(0, 0, w, h) || 1;
    const spots = (from, to, size) => (to - from + 2 * PAD <= size + 1 ? [(from + to - size) / 2] : [from - PAD, from - PAD / 3, (from + to - size) / 2, to + PAD - size]);
    let top = -1;
    // Wider than that: a cut between two columns if there is one, else all of it.
    const [least, widest] = typeof hand === "number" ? [0.78 * aim, 1.061 * aim] : bw <= WIDE ? [Math.max(MIN, bw), Math.max(MIN, bw) * 1.1] : [0.78 * aim, Math.min(most, bw)];
    for (let size = least; size <= widest + 0.5; size += 8) {
      const W = Math.min(most, size);
      const H = W * 0.625;
      spots(x0, x1, W).forEach((sx, i, xs) =>
        spots(y0, y1, H).filter((_, j, all) => j !== 1 || all.length === 1).forEach((sy, j, ys) => {
          const [x, y] = [inside(sx, W, w, open.l, open.r), inside(sy, H, h, open.t, open.b)];
          // What a cut edge goes through: best nothing, worst a word. At the foot a thing may go on; not at its top or sides.
          const side = (x + W < x1 - 4 ? at(x + W - 7, y, x + W, y + H) / H : 0) + (x > x0 + 4 ? at(x, y, x + 7, y + H) / H : 0) + (y > y0 - 4 ? (6 * at(x, y, x + W, y + 9)) / W : 0);
          const foot = y + H < y1 - 4 ? at(x, y + H - 7, x + W, y + H) / W : 0;
          const from = (xs.length === 1 ? 1 : i < 2 ? 1.3 : i === 2 ? 1.05 : 0.9) * (ys.length === 1 ? 1 : j < 2 ? 1.5 : j === 2 ? 1 : 0.9);
          const score = ((at(x, y, x + W, y + H) / all) * from * (aim / W) ** (bw <= WIDE ? 0.7 : 1.6)) / (1 + foot / 6 + side * 2);
          if (score > top) [top, best] = [score, [x, y, W]];
        }),
      );
    }
  }
  const out = [best[0] / w, best[1] / h, best[2] / w].map(round);
  return out[0] === 0 && out[1] === 0 && out[2] === 1000 ? undefined : out;
}

const browser = await chromium.launch();
const page = await browser.newPage();
let missing = 0;
for (const slug of only ?? items.keys()) {
  const g = grounds[slug];
  const dir = path.join(THUMBS, slug);
  const n = fs.existsSync(dir) && fs.readdirSync(dir).map((f) => f.match(/^(\d+)-light\.jpg$/)?.[1]).filter(Boolean).sort((a, b) => a - b)[0];
  if (!g?.b || !n) {
    missing++;
    continue;
  }
  const cut = g.l[2] === "c" && g.d[2] === "c";
  const file = path.join(dir, cut ? `${n}-light-cut.webp` : `${n}-light.jpg`);
  const crop = g.b[2] > 720 ? undefined : windowOf(slug, await page.evaluate(`(${look})(${JSON.stringify(fs.readFileSync(file, "base64"))}, "${cut ? "webp" : "jpeg"}")`), g.b, cut);
  if (crop) crops[slug] = crop;
  else delete crops[slug];
}
await browser.close();
const names = Object.keys(crops).sort();
fs.writeFileSync(FILE, `{\n${names.map((s) => `${JSON.stringify(s)}: ${JSON.stringify(crops[s])}`).join(",\n")}\n}\n`);
console.log(`crops: ${names.length} windows${missing ? `, ${missing} items without a picture in ${path.relative(ROOT, THUMBS)}` : ""}`);
