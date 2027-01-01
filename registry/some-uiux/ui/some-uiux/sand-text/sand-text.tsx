"use client";

/**
 * SandText: a one-line headline built from grains of sand on a canvas. The letters are rasterised into a grid of
 * cells; grains pour in from the top edge, fall through the cells like sand in an hourglass and pack each letter from
 * its floor up, because a grain inside a letter can only move into other cells of that letter. The pointer scoops the
 * grains it passes and throws them with its own speed; they tumble, land and pile. Once the pointer rests, the letters
 * fill again from above, and sand left outside them fades away. A new text sets the old letters loose and pours the
 * new ones in.
 * The frame loop runs only while grains move, and sleeps off screen and in a hidden tab. Reduced motion draws the
 * letters whole, without digging, and swaps the text at once. The real text is a visually hidden heading.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface SandTextProps {
  /** The headline. Keep it to a short line: it is fitted to the width. A new value collapses the old letters and pours the new ones. */
  text: string;
  /** Size of one grain in CSS px. Default 2.5. */
  grain?: number;
  /** How far around the pointer grains are scooped up, in CSS px. Default 18. */
  reach?: number;
  /** Grain colours (any CSS colour). Each grain takes one and a slightly lighter or darker shade of it. Default: the text colour. */
  colors?: string[];
  /** The element of the hidden text that screen readers and search engines read. Default "h2". */
  as?: "p" | "h1" | "h2" | "h3";
  /** Set the font size, weight and family here: the letters follow them. The box is 1.6em tall, which leaves room for piles. */
  className?: string;
  style?: CSSProperties;
}

const EMPTY = 0;
const LOOSE = 1;
const STUCK = 2;
/** Bit on a grain's tone: poured in to fill a letter, so it does not fade on the way down. */
const POURED = 64;
const SHADES = 8;
const MAX_CELLS = 96_000;
const MAX_FLYING = 6000;
/** How long the pointer must rest before the letters heal, in ms. */
const HEAL_AFTER = 480;
const SUBSTEPS = 3;

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tone: number;
}

interface Field {
  cols: number;
  rows: number;
  cell: Uint8Array;
  tone: Uint8Array;
  alpha: Uint8Array;
  mask: Uint8Array;
  /** Topmost letter cell in each column, or -1. */
  top: Int32Array;
  maskCount: number;
  flying: Grain[];
  image: ImageData | null;
}

function makeField(cols: number, rows: number): Field {
  const n = cols * rows;
  return { cols, rows, cell: new Uint8Array(n), tone: new Uint8Array(n), alpha: new Uint8Array(n), mask: new Uint8Array(n), top: new Int32Array(cols).fill(-1), maskCount: 0, flying: [], image: null };
}

/** Any CSS colour to RGB, through a 1px canvas (handles oklch, lab, color-mix and variables already resolved). */
function toRgb(ctx: CanvasRenderingContext2D, color: string): [number, number, number] {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
}

/** SHADES tones per colour, from a little darker to a little lighter, as packed RGB. */
function buildPalette(rgbs: [number, number, number][]) {
  const out = new Uint32Array(Math.max(1, rgbs.length) * SHADES);
  rgbs.forEach(([r, g, b], c) => {
    for (let s = 0; s < SHADES; s++) {
      const k = (s / (SHADES - 1)) * 0.28 - 0.14;
      const mix = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
      out[c * SHADES + s] = (mix(r) << 16) | (mix(g) << 8) | mix(b);
    }
  });
  return out;
}

export function SandText({ text, grain = 2.5, reach = 18, colors, as: Tag = "h2", className, style }: SandTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const textRef = useRef(text);
  const setText = useRef<(t: string) => void>(() => {});
  const recolor = useRef<() => void>(() => {});
  const colorsRef = useRef(colors);
  const colorKey = colors?.join("|") ?? "";

  useEffect(() => {
    const box = root.current;
    const view = canvas.current;
    if (!box || !view) return;
    const ctx = view.getContext("2d");
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d", { willReadFrequently: true });
    if (!ctx || !offCtx) return;

    let seed = 0x9e3779b9;
    const rand = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };

    let field = makeField(1, 1);
    let palette = new Uint32Array(SHADES);
    let toneCount = 1;
    let cellPx = grain;
    let raf = 0;
    let last = 0;
    let visible = false;
    let started = false;
    let reduced = prefersReducedMotion();
    let pointer: { x: number; y: number; vx: number; vy: number; at: number; inside: boolean } = { x: 0, y: 0, vx: 0, vy: 0, at: -1e9, inside: false };
    let quietFrames = 0;
    let pending = new Int32Array(1);
    let entry = new Int32Array(1);
    let recount = 0;
    // Grains a heal may pour. A pocket the sand cannot reach would otherwise take grains for ever; once this runs
    // out, what is still missing fills in place.
    let budget = 0;
    let wasHealing = false;

    // Colours go through a hidden probe first, so CSS variables and theme tokens resolve before the canvas reads them.
    const probe = document.createElement("span");
    probe.hidden = true;
    box.append(probe);
    const readPalette = () => {
      const own = colorsRef.current;
      const sample = own?.length ? own : ["currentColor"];
      const rgbs = sample.map((c) => {
        probe.style.color = c;
        return toRgb(offCtx, getComputedStyle(probe).color);
      });
      palette = buildPalette(rgbs);
      toneCount = rgbs.length * SHADES;
    };
    const randomTone = () => Math.floor(rand() * toneCount);

    /** Rasterises the text into the letter mask at the current grid size. */
    const rasterise = (f: Field, value: string) => {
      f.mask.fill(0);
      f.top.fill(-1);
      f.maskCount = 0;
      const cs = getComputedStyle(box);
      const fontPx = parseFloat(cs.fontSize) || 48;
      off.width = f.cols;
      off.height = f.rows;
      const unit = fontPx / cellPx;
      const font = (size: number) => `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      offCtx.font = font(unit);
      const spacing = parseFloat(cs.letterSpacing);
      if ("letterSpacing" in offCtx && Number.isFinite(spacing)) (offCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing / cellPx}px`;
      const w = offCtx.measureText(value).width;
      const size = w > f.cols * 0.92 ? (unit * f.cols * 0.92) / w : unit;
      offCtx.font = font(size);
      offCtx.textAlign = "center";
      offCtx.textBaseline = "alphabetic";
      offCtx.clearRect(0, 0, f.cols, f.rows);
      offCtx.fillStyle = "#000";
      // Baseline a little over two thirds down: descenders fit, and piles have room on the floor.
      offCtx.fillText(value, f.cols / 2, Math.round(f.rows * 0.7));
      const data = offCtx.getImageData(0, 0, f.cols, f.rows).data;
      for (let i = 0; i < f.cols * f.rows; i++) {
        if ((data[i * 4 + 3] ?? 0) > 120) {
          f.mask[i] = 1;
          f.maskCount++;
          const x = i % f.cols;
          if (f.top[x] === -1) f.top[x] = Math.floor(i / f.cols);
        }
        // A grain stuck in a letter that is no longer there falls.
        else if (f.cell[i] === STUCK) f.cell[i] = LOOSE;
      }
    };

    const fillWhole = (f: Field) => {
      for (let i = 0; i < f.mask.length; i++) {
        if (f.mask[i]) {
          f.cell[i] = STUCK;
          f.tone[i] = randomTone();
          f.alpha[i] = 255;
        } else f.cell[i] = EMPTY;
      }
      f.flying = [];
    };

    const paint = () => {
      const f = field;
      if (!f.image || f.image.width !== f.cols || f.image.height !== f.rows) f.image = offCtx.createImageData(f.cols, f.rows);
      const px = new Uint32Array(f.image.data.buffer);
      px.fill(0);
      const put = (i: number, tone: number, a: number) => {
        const rgb = palette[(tone & 63) % palette.length] ?? 0;
        // ImageData is RGBA in memory: little-endian 32-bit words read ABGR.
        px[i] = (a << 24) | ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff);
      };
      for (let i = 0; i < f.cell.length; i++) if (f.cell[i] !== EMPTY) put(i, f.tone[i] ?? 0, f.alpha[i] ?? 255);
      for (const g of f.flying) {
        const x = Math.round(g.x);
        const y = Math.round(g.y);
        if (x >= 0 && x < f.cols && y >= 0 && y < f.rows) put(y * f.cols + x, g.tone, 255);
      }
      offCtx.putImageData(f.image, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, view.width, view.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, f.cols, f.rows, 0, 0, f.cols * cellPx * (view.width / view.clientWidth || 1), f.rows * cellPx * (view.height / view.clientHeight || 1));
    };

    /** Lays out the grid for the box size, keeping the letters' state as whole letters. */
    const layout = () => {
      const rect = box.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      cellPx = grain;
      if ((rect.width / cellPx) * (rect.height / cellPx) > MAX_CELLS) cellPx = Math.sqrt((rect.width * rect.height) / MAX_CELLS);
      const cols = Math.max(1, Math.floor(rect.width / cellPx));
      const rows = Math.max(1, Math.floor(rect.height / cellPx));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      view.width = Math.round(rect.width * dpr);
      view.height = Math.round(rect.height * dpr);
      const fresh = field.cols !== cols || field.rows !== rows;
      if (fresh) field = makeField(cols, rows);
      pending = new Int32Array(cols);
      entry = new Int32Array(cols);
      readPalette();
      rasterise(field, textRef.current);
      // A resize redraws the letters whole: replaying the pour on every width change would be noise.
      if (fresh && started) fillWhole(field);
      paint();
    };

    const recountPending = () => {
      const f = field;
      pending.fill(0);
      entry.fill(0);
      // Where a column's sand enters: the top edge, or just under whatever sits above its highest missing cell (the
      // dot of an i, an arch), so the stem under it still fills.
      for (let x = 0; x < f.cols; x++) {
        let ty = -1;
        for (let y = 0; y < f.rows; y++) {
          const i = y * f.cols + x;
          if (f.mask[i] && f.cell[i] === EMPTY) {
            ty = y;
            break;
          }
        }
        if (ty < 0) continue;
        let y = ty - 1;
        while (y >= 0 && f.cell[y * f.cols + x] === EMPTY && !f.mask[y * f.cols + x]) y--;
        entry[x] = y + 1;
      }
      for (let i = 0; i < f.mask.length; i++) if (f.mask[i] && f.cell[i] === EMPTY) pending[i % f.cols]! += 1;
      // Grains already falling above a letter are on their way.
      for (let x = 0; x < f.cols; x++) {
        const top = f.top[x] ?? -1;
        if (top < 0 || (pending[x] ?? 0) === 0) continue;
        for (let y = 0; y < top; y++) if (f.cell[y * f.cols + x] === LOOSE) pending[x]! -= 1;
      }
    };

    const missingCount = () => {
      let n = 0;
      for (let i = 0; i < field.mask.length; i++) if (field.mask[i] && field.cell[i] === EMPTY) n++;
      return n;
    };

    /** One step of the falling-sand automaton. Returns how many grains moved. */
    const step = (parity: number, healing: boolean) => {
      const { cols, rows, cell, mask, tone, alpha } = field;
      let moved = 0;
      for (let y = rows - 1; y >= 0; y--) {
        const ltr = ((y + parity) & 1) === 0;
        for (let k = 0; k < cols; k++) {
          const x = ltr ? k : cols - 1 - k;
          const i = y * cols + x;
          if (cell[i] !== LOOSE) continue;
          const jar = mask[i] === 1;
          let to = -1;
          if (y < rows - 1) {
            const b = i + cols;
            if (cell[b] === EMPTY && (!jar || mask[b])) to = b;
            else {
              const left = rand() < 0.5;
              const d1 = left ? (x > 0 ? b - 1 : -1) : x < cols - 1 ? b + 1 : -1;
              const d2 = left ? (x < cols - 1 ? b + 1 : -1) : x > 0 ? b - 1 : -1;
              if (d1 >= 0 && cell[d1] === EMPTY && (!jar || mask[d1])) to = d1;
              else if (d2 >= 0 && cell[d2] === EMPTY && (!jar || mask[d2])) to = d2;
            }
          }
          if (to >= 0) {
            cell[to] = LOOSE;
            tone[to] = tone[i] ?? 0;
            alpha[to] = alpha[i] ?? 255;
            cell[i] = EMPTY;
            moved++;
          } else if (jar) {
            // At rest inside a letter: part of the letter again.
            cell[i] = STUCK;
            tone[i] = (tone[i] ?? 0) & ~POURED;
            alpha[i] = 255;
          } else {
            tone[i] = (tone[i] ?? 0) & ~POURED;
            if (healing) {
              // Resting sand outside a letter fades out.
              const a = (alpha[i] ?? 255) - (3 + Math.floor(rand() * 6));
              if (a <= 0) cell[i] = EMPTY;
              else alpha[i] = a;
              moved++;
            }
          }
        }
      }
      return moved;
    };

    const pour = () => {
      const f = field;
      if (budget <= 0) return 0;
      if (++recount % 6 === 1) recountPending();
      const rate = Math.min(budget, Math.max(12, Math.ceil(f.maskCount / 60)));
      const columns: number[] = [];
      for (let x = 0; x < f.cols; x++) if ((pending[x] ?? 0) > 0) columns.push(x);
      if (!columns.length) return 0;
      let spawned = 0;
      for (let n = 0; n < rate && columns.length; n++) {
        const pick = Math.floor(rand() * columns.length);
        const x = columns[pick] ?? 0;
        const y = (entry[x] ?? 0) + Math.floor(rand() * 3);
        const i = y * f.cols + x;
        if (f.cell[i] !== EMPTY) continue;
        f.cell[i] = LOOSE;
        f.tone[i] = randomTone() | POURED;
        f.alpha[i] = 255;
        spawned++;
        budget--;
        pending[x] = (pending[x] ?? 0) - 1;
        if ((pending[x] ?? 0) <= 0) columns.splice(pick, 1);
      }
      return spawned;
    };

    /** Cells nobody can pour into (sealed pockets): after a quiet spell, they fill in place a few at a time. */
    const seal = () => {
      const f = field;
      const holes: number[] = [];
      for (let i = 0; i < f.mask.length; i++) if (f.mask[i] && f.cell[i] === EMPTY) holes.push(i);
      const take = Math.max(6, Math.ceil(holes.length / 10));
      for (let n = 0; n < take && holes.length; n++) {
        const k = Math.floor(rand() * holes.length);
        const i = holes[k] ?? 0;
        holes[k] = holes[holes.length - 1] ?? 0;
        holes.pop();
        f.cell[i] = STUCK;
        f.tone[i] = randomTone();
        f.alpha[i] = 255;
      }
      return holes.length;
    };

    const fly = () => {
      const f = field;
      const keep: Grain[] = [];
      for (const g of f.flying) {
        const px = g.x;
        const py = g.y;
        g.vy += 0.16;
        g.vx *= 0.985;
        g.x += g.vx;
        g.y += g.vy;
        const x = Math.round(g.x);
        const y = Math.round(g.y);
        if (x < 0 || x >= f.cols || g.y > f.rows + 2) continue;
        if (y < 0) {
          keep.push(g);
          continue;
        }
        const hit = y >= f.rows || f.cell[y * f.cols + x] !== EMPTY;
        if (!hit) {
          keep.push(g);
          continue;
        }
        // Land in the nearest free cell at or above where it was last frame.
        const lx = Math.min(f.cols - 1, Math.max(0, Math.round(px)));
        let ly = Math.min(f.rows - 1, Math.max(0, Math.round(py)));
        while (ly >= 0 && f.cell[ly * f.cols + lx] !== EMPTY) ly--;
        if (ly < 0) continue;
        const i = ly * f.cols + lx;
        f.cell[i] = LOOSE;
        f.tone[i] = g.tone & ~POURED;
        f.alpha[i] = 255;
      }
      f.flying = keep;
    };

    const dig = () => {
      const f = field;
      const r = reach / cellPx;
      const cx = pointer.x / cellPx;
      const cy = pointer.y / cellPx;
      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (speed < 0.05) return;
      const x0 = Math.max(0, Math.floor(cx - r));
      const x1 = Math.min(f.cols - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r));
      const y1 = Math.min(f.rows - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy);
          if (d > r) continue;
          const i = y * f.cols + x;
          if (f.cell[i] === EMPTY || f.flying.length >= MAX_FLYING) continue;
          const push = (1 - d / r) * 0.9;
          const out = d || 1;
          f.flying.push({
            x,
            y,
            vx: pointer.vx * (0.35 + rand() * 0.5) + (dx / out) * push + (rand() - 0.5) * 0.6,
            vy: pointer.vy * (0.35 + rand() * 0.5) + (dy / out) * push - rand() * 1.1,
            tone: f.tone[i] ?? 0,
          });
          f.cell[i] = EMPTY;
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - last);
      last = now;
      const healing = now - pointer.at > HEAL_AFTER;
      if (healing && !wasHealing) {
        budget = Math.ceil(missingCount() * 1.6) + 60;
        recount = 0;
      }
      wasHealing = healing;
      if (pointer.inside && !healing) dig();
      pointer.vx *= 0.5;
      pointer.vy *= 0.5;
      fly();
      let moved = 0;
      const steps = Math.max(1, Math.round((SUBSTEPS * dt) / 16.7));
      for (let s = 0; s < steps; s++) moved += step(s + Math.floor(now), healing);
      let spawned = 0;
      if (healing) spawned = pour();
      let holes = 0;
      if (healing && !moved && !spawned && !field.flying.length) {
        quietFrames++;
        if (quietFrames > 12) holes = seal();
        else holes = 1;
      } else quietFrames = 0;
      paint();
      const busy = moved > 0 || spawned > 0 || field.flying.length > 0 || holes > 0 || !healing;
      if (busy && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const run = () => {
      if (raf || !visible || document.hidden || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    setText.current = (value: string) => {
      textRef.current = value;
      rasterise(field, value);
      // Not on screen yet: the plain-text stand-in shows the new text, and the pour plays on arrival.
      if (!started) return;
      if (reduced) {
        fillWhole(field);
        paint();
        return;
      }
      // The old letters come loose and fall; the new ones pour in.
      for (let i = 0; i < field.cell.length; i++) {
        if (field.cell[i] === STUCK) field.cell[i] = LOOSE;
        field.tone[i] = (field.tone[i] ?? 0) & ~POURED;
      }
      pointer.at = -1e9;
      wasHealing = false;
      run();
    };

    const local = (e: PointerEvent) => {
      const r = view.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (reduced || !started) return;
      if (e.pointerType !== "mouse" && e.buttons === 0) return;
      const p = local(e);
      const dtp = Math.max(8, e.timeStamp - pointer.at);
      if (pointer.inside && e.timeStamp - pointer.at < 120) {
        // Pointer speed in cells per frame.
        pointer.vx = (((p.x - pointer.x) / cellPx) * 16.7) / dtp;
        pointer.vy = (((p.y - pointer.y) / cellPx) * 16.7) / dtp;
      }
      pointer = { ...pointer, x: p.x, y: p.y, at: e.timeStamp, inside: true };
      run();
    };
    const onLeave = () => {
      pointer.inside = false;
      pointer.at = Math.min(pointer.at, performance.now() - HEAL_AFTER + 120);
      run();
    };

    // The first time the headline is on screen: the plain-text stand-in gives way to the canvas.
    const start = () => {
      if (started) return;
      started = true;
      box.dataset.ready = "";
      if (reduced) {
        fillWhole(field);
        paint();
        return;
      }
      pointer.at = -1e9;
      wasHealing = false;
      run();
    };

    const ro = new ResizeObserver(() => {
      layout();
      run();
    });
    ro.observe(box);
    const offPaper = onPaper(layout, () => view);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) {
        start();
        run();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(box);
    const onVisibility = () => (document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : run());
    document.addEventListener("visibilitychange", onVisibility);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      reduced = motion.matches;
      if (reduced) {
        cancelAnimationFrame(raf);
        raf = 0;
        fillWhole(field);
        paint();
      }
    };
    motion.addEventListener("change", onMotion);
    recolor.current = () => {
      readPalette();
      paint();
    };
    // The theme decides the default grain colour: repaint when it flips.
    const theme = new MutationObserver(recolor.current);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = recolor.current;
    scheme.addEventListener("change", onScheme);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerdown", onMove);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("pointercancel", onLeave);
    let alive = true;
    // Webfonts change the letter shapes: rasterise again once they are in.
    document.fonts?.ready.then(() => {
      if (!alive) return;
      rasterise(field, textRef.current);
      if (!started) return;
      if (reduced) fillWhole(field);
      paint();
      run();
    });

    return () => {
      alive = false;
      probe.remove();
      ro.disconnect();
      offPaper();
      io.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      scheme.removeEventListener("change", onScheme);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerdown", onMove);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("pointercancel", onLeave);
      cancelAnimationFrame(raf);
      setText.current = () => {};
      recolor.current = () => {};
    };
  }, [grain, reach]);

  useEffect(() => {
    if (textRef.current !== text) setText.current(text);
  }, [text]);

  useEffect(() => {
    colorsRef.current = colors;
    recolor.current();
    // Keyed by the joined colours, so a new array with the same colours does nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorKey]);

  return (
    <div
      ref={root}
      data-slot="sand-text"
      className={cn("group/sand relative block h-[1.6em] w-full touch-pan-y text-[clamp(2.75rem,10vw,5rem)] leading-none font-bold tracking-tight text-foreground select-none", className)}
      style={style}
    >
      <Tag className="sr-only">{text}</Tag>
      {/* Before the script runs (and without it) the headline shows as plain text. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-[0.7em] -translate-y-[0.72em] truncate text-center group-data-ready/sand:invisible">
        {text}
      </span>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
    </div>
  );
}
