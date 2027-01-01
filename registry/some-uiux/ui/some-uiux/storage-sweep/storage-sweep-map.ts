// The disk map of Storage Sweep: how many blocks each item gets, and the canvas that draws them. No React.

import { onPaper } from "@/lib/some-uiux/utils";

export interface MapItem {
  id: string;
  size: number;
  /** Any CSS colour, including var(--token). */
  color: string;
}

/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/sector-scan at dae24ee. */

export const sizeOf = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);

/**
 * Shares `cells` blocks out by size, largest remainder first. Anything above zero gets at least one block, so a small
 * item never disappears from the map; the largest items give those blocks up.
 */
export function shareCells(sizes: readonly number[], capacity: number, cells: number): number[] {
  const used = sizes.reduce((a, b) => a + sizeOf(b), 0);
  const total = Math.max(sizeOf(capacity), used);
  if (!total || cells <= 0) return sizes.map(() => 0);
  const exact = sizes.map((s) => (sizeOf(s) / total) * cells);
  const out = exact.map((e) => (e > 0 ? Math.max(1, Math.floor(e)) : 0));
  const want = Math.min(cells, Math.max(Math.round((used / total) * cells), out.filter(Boolean).length));
  let sum = out.reduce((a, b) => a + b, 0);
  const byRest = exact.map((e, i) => ({ i, rest: e - Math.floor(e) })).sort((a, b) => b.rest - a.rest);
  for (let k = 0; sum < want && byRest.length; k = (k + 1) % byRest.length) {
    const i = byRest[k]!.i;
    if (!exact[i]) continue;
    out[i]!++;
    sum++;
  }
  while (sum > want) {
    const big = out.indexOf(Math.max(...out));
    if (out[big]! <= 1) break;
    out[big]!--;
    sum--;
  }
  return out;
}

const PITCH = 9;
const CELL = 7;
/** Room under the map for blocks that fall out of it. */
export const MAP_BLEED = 28;

interface Block {
  item: string;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** When its move starts; 0 is at rest. */
  moveAt: number;
  /** When it appears; 0 is already there. */
  bornAt: number;
}

interface Debris {
  color: string;
  x: number;
  y: number;
  at: number;
  drift: number;
  fall: number;
}

const MOVE = 420;
const BORN = 240;
const FALL = 620;
const out3 = (t: number) => 1 - (1 - t) ** 3;
const unit = (t: number) => Math.min(1, Math.max(0, t));
/** The same scatter every time for the same block. */
const noise = (n: number) => {
  const s = Math.sin(n * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export interface SweepMap {
  update(items: readonly MapItem[], capacity: number): void;
  focus(id: string | null): void;
  scan(on: boolean): void;
  /** Which item owns the block at a point, in CSS px from the map's top left. */
  at(x: number, y: number): string | null;
  destroy(): void;
}

/** Draws the map into `canvas`, whose box is the map plus {@link MAP_BLEED} under it. Runs frames only while something moves. */
export function createSweepMap(canvas: HTMLCanvasElement, reduced: () => boolean): SweepMap {
  const ctx = canvas.getContext("2d");
  let items: readonly MapItem[] = [];
  let capacity = 1;
  let cols = 0;
  let rows = 0;
  let width = 0;
  let blocks: Block[] = [];
  let debris: Debris[] = [];
  let colors = new Map<string, string>();
  let idle = "";
  let focused: string | null = null;
  let scanning = false;
  let visible = true;
  let first = true;
  let raf = 0;

  const probe = document.createElement("span");
  probe.hidden = true;
  canvas.parentElement?.append(probe);
  const resolve = (value: string) => {
    probe.style.color = "";
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  const readColors = () => {
    colors = new Map(items.map((i) => [i.id, resolve(i.color)]));
    idle = resolve("color-mix(in srgb, var(--foreground) 9%, transparent)");
  };
  // The logical order runs from the reader's side, so the map fills from the right in a right-to-left page.
  const rtl = () => getComputedStyle(canvas).direction === "rtl";
  let mirrored = false;
  const px = (col: number) => (mirrored ? width - CELL - col * PITCH : col * PITCH);

  const place = (animate: boolean) => {
    const now = performance.now();
    const share = shareCells(items.map((i) => i.size), capacity, cols * rows);
    const old = new Map<string, Block[]>();
    for (const b of blocks) old.set(b.item, [...(old.get(b.item) ?? []), b]);
    const next: Block[] = [];
    let n = 0;
    let lost = 0;
    items.forEach((item, i) => {
      const had = old.get(item.id) ?? [];
      for (let k = 0; k < share[i]!; k++, n++) {
        const toX = Math.floor(n / rows);
        const toY = n % rows;
        const was = had[k];
        next.push(was ? { ...was, fromX: was.x, fromY: was.y, toX, toY, moveAt: was.x !== toX || was.y !== toY ? now : 0 } : { item: item.id, x: toX, y: toY, fromX: toX, fromY: toY, toX, toY, moveAt: 0, bornAt: now + (toX / Math.max(1, cols)) * 260 });
      }
      old.set(item.id, had.slice(share[i]));
    });
    if (animate) {
      for (const [id, gone] of old) {
        const color = colors.get(id);
        if (!color) continue;
        gone.forEach((b, k) => {
          lost++;
          const r = noise(k * 31 + b.x * 7 + b.y);
          debris.push({ color, x: b.x, y: b.y, at: now + r * 220 + (rows - b.y) * 12, drift: (noise(k * 17 + b.x) - 0.5) * 22, fall: 26 + r * 34 });
        });
      }
      // The gap closes once most of it has crumbled.
      if (lost) for (const b of next) if (b.moveAt) b.moveAt += 300;
    }
    blocks = next;
    if (!animate) {
      debris = [];
      for (const b of blocks) {
        b.x = b.toX;
        b.y = b.toY;
        b.moveAt = b.bornAt = 0;
      }
    }
  };

  const draw = (now: number): boolean => {
    if (!ctx || !width) return false;
    let busy = false;
    ctx.clearRect(0, 0, width, rows * PITCH + MAP_BLEED);
    ctx.fillStyle = idle;
    ctx.globalAlpha = 1;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) ctx.fillRect(px(c) + 2, r * PITCH + 2, CELL - 4, CELL - 4);
    const beam = scanning && !reduced() ? ((now / 1500) % 1) * (cols + 16) - 8 : null;
    for (const b of blocks) {
      if (b.moveAt) {
        const t = out3(unit((now - b.moveAt) / MOVE));
        b.x = b.fromX + (b.toX - b.fromX) * t;
        b.y = b.fromY + (b.toY - b.fromY) * t;
        if (t >= 1) b.moveAt = 0;
        else busy = true;
      }
      let born = 1;
      if (b.bornAt) {
        born = out3(unit((now - b.bornAt) / BORN));
        if (born >= 1) b.bornAt = 0;
        else busy = true;
      }
      if (!born) continue;
      let alpha = focused === null || focused === b.item ? 1 : 0.24;
      if (beam !== null) alpha *= 0.42 + 0.58 * Math.max(0, 1 - Math.abs(b.x - beam) / 7);
      ctx.globalAlpha = alpha * born;
      ctx.fillStyle = colors.get(b.item) ?? idle;
      const s = CELL * (0.4 + 0.6 * born);
      const at = (CELL - s) / 2;
      ctx.beginPath();
      ctx.roundRect(px(b.x) + at, b.y * PITCH + at, s, s, 1.5);
      ctx.fill();
    }
    debris = debris.filter((d) => now - d.at < FALL);
    for (const d of debris) {
      const t = unit((now - d.at) / FALL);
      busy = true;
      const s = CELL * (1 - t * 0.55);
      ctx.globalAlpha = 1 - t * t;
      ctx.fillStyle = d.color;
      ctx.fillRect(px(d.x) + (CELL - s) / 2 + d.drift * t, d.y * PITCH + (CELL - s) / 2 + d.fall * t * t, s, s);
    }
    ctx.globalAlpha = 1;
    return busy || beam !== null;
  };
  const tick = (now: number) => {
    raf = 0;
    if (draw(now) && visible) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const measure = () => {
    const box = canvas.getBoundingClientRect();
    const w = canvas.clientWidth || box.width;
    const h = canvas.clientHeight || box.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.max(1, Math.floor((w + PITCH - CELL) / PITCH));
    rows = Math.max(1, Math.floor((h - MAP_BLEED + PITCH - CELL) / PITCH));
    width = w;
    mirrored = rtl();
    place(false);
    draw(performance.now());
  };

  const ro = new ResizeObserver(measure);
  ro.observe(canvas);
  const offPaper = onPaper(measure, () => canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) wake();
  });
  io.observe(canvas);
  // The theme is a class (or an attribute) on <html>, or the system's.
  const retint = () => {
    readColors();
    wake();
  };
  const mo = new MutationObserver(retint);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", retint);

  return {
    update(nextItems, nextCapacity) {
      const kept = colors;
      items = nextItems;
      capacity = nextCapacity;
      readColors();
      // Blocks of an item that is gone still need its colour while they fall.
      const now = colors;
      colors = new Map([...kept, ...now]);
      if (width) place(!first && !reduced());
      colors = now;
      first = false;
      wake();
    },
    focus(id) {
      focused = id;
      wake();
    },
    scan(on) {
      scanning = on;
      wake();
    },
    at(x, y) {
      const col = Math.floor((mirrored ? width - x : x) / PITCH);
      const row = Math.floor(y / PITCH);
      if (col < 0 || row < 0 || row >= rows) return null;
      return blocks[col * rows + row]?.item ?? null;
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      offPaper();
      io.disconnect();
      mo.disconnect();
      scheme.removeEventListener("change", retint);
      probe.remove();
    },
  };
}
