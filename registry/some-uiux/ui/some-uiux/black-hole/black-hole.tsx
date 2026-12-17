"use client";

/**
 * BlackHole: a remove-and-undo transition for items in a list or a grid. Wrap the content; the ref's `vanish` cuts
 * each chosen item into small tiles (copies of it, each clipped to one tile) that fall along a wind down
 * into a pinpoint singularity, nearer tiles first so the item stretches into an arm, while the items around it lean toward the hole.
 * The hole opens with an overshoot, swells as it feeds, then caves in with a single faint ripple. `restore` plays it the
 * other way: the hole opens and the tiles spiral back out into place.
 * The copies live in an overlay hidden from assistive technology and are removed when the run ends; the real items
 * stay hidden (visibility) until you drop them from your state. Runs queue. Reduced motion fades items in 200ms;
 * a hidden tab or an off-screen wrapper skips the effect.
 */
import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface BlackHoleRunOptions {
  /** Where the hole opens: a point in viewport coordinates, or an element (its centre), such as the button that deletes. Default: the middle of the items. */
  center?: { x: number; y: number } | Element | null;
  /** Seconds the run lasts; restore is a little quicker. Default 1.1. */
  duration?: number;
}

export interface BlackHoleRef {
  /** Sends the elements into the hole. They remain in the DOM, invisible: drop them from state once it settles. */
  vanish: (targets: Element[], options?: BlackHoleRunOptions) => Promise<void>;
  /** Brings elements back, the reverse trip. Run it from useLayoutEffect once the items render again: they turn invisible before paint, then fly home. */
  restore: (targets: Element[], options?: BlackHoleRunOptions) => Promise<void>;
}

export interface BlackHoleProps {
  /** The list or grid holding the items. */
  children: ReactNode;
  ref?: Ref<BlackHoleRef>;
  className?: string;
  style?: CSSProperties;
}

/** At most this many tiles per run, so a big selection stays light. */
const MAX_TILES = 180;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

interface Tile {
  el: HTMLElement;
  /** Tile centre relative to the overlay. */
  cx: number;
  cy: number;
  r0: number;
  a0: number;
  /** 0 for the tile nearest the hole, 1 for the farthest. */
  q: number;
}

function centerOf(c: BlackHoleRunOptions["center"], rects: DOMRect[]): { x: number; y: number } {
  if (c instanceof Element) {
    const r = c.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  if (c) return c;
  let x = 0;
  let y = 0;
  for (const r of rects) {
    x += r.left + r.width / 2;
    y += r.top + r.height / 2;
  }
  return { x: x / Math.max(1, rects.length), y: y / Math.max(1, rects.length) };
}

function hide(targets: HTMLElement[], hidden: boolean) {
  for (const t of targets) t.style.visibility = hidden ? "hidden" : "";
}

/** The fade for reduced motion: 200ms of opacity, then the item is hidden (or shown). */
function fade(targets: HTMLElement[], out: boolean): Promise<void> {
  if (!out) hide(targets, false);
  const runs = targets.map((t) => t.animate([{ opacity: out ? 1 : 0 }, { opacity: out ? 0 : 1 }], { duration: 200, easing: "ease-out" }));
  return Promise.all(runs.map((a) => a.finished.catch(() => undefined))).then(() => {
    if (out) hide(targets, true);
    runs.forEach((a) => a.cancel());
  });
}

/** One run of the effect. `out` pulls the items in; otherwise they come back out. */
function play(root: HTMLElement, overlay: HTMLElement, elements: Element[], options: BlackHoleRunOptions, out: boolean, alive: () => boolean): Promise<void> {
  const targets = elements.filter((e): e is HTMLElement => e instanceof HTMLElement && e.isConnected);
  if (!targets.length) return Promise.resolve();
  const rootBox = root.getBoundingClientRect();
  const offscreen = rootBox.bottom < 0 || rootBox.top > window.innerHeight || rootBox.width === 0;
  if (document.hidden || offscreen || !alive()) {
    hide(targets, out);
    return Promise.resolve();
  }
  if (prefersReducedMotion()) {
    if (!out) hide(targets, true);
    return fade(targets, out);
  }

  const rects = targets.map((t) => t.getBoundingClientRect());
  const left = rootBox.left + root.clientLeft;
  const top = rootBox.top + root.clientTop;
  const o = centerOf(options.center, rects);
  const ox = o.x - left;
  const oy = o.y - top;
  const area = rects.reduce((s, r) => s + r.width * r.height, 0);
  const size = Math.max(12, Math.min(44, Math.sqrt(area / MAX_TILES)));

  // Copies of each item, one per tile, each clipped to its tile.
  const tiles: Tile[] = [];
  const frag = document.createDocumentFragment();
  targets.forEach((t, k) => {
    const r = rects[k];
    if (!r || r.width === 0 || r.height === 0) return;
    const parent = t.parentElement ? getComputedStyle(t.parentElement) : null;
    const cols = Math.max(1, Math.ceil(r.width / size));
    const rows = Math.max(1, Math.ceil(r.height / size));
    const tw = r.width / cols;
    const th = r.height / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const box = document.createElement("div");
        const x = r.left - left;
        const y = r.top - top;
        box.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${r.width}px;height:${r.height}px;margin:0;will-change:transform,opacity;transform-origin:${(col + 0.5) * tw}px ${(row + 0.5) * th}px;clip-path:inset(${row * th}px ${r.width - (col + 1) * tw}px ${r.height - (row + 1) * th}px ${col * tw}px)`;
        if (parent) {
          box.style.color = parent.color;
          box.style.font = parent.font;
          box.style.letterSpacing = parent.letterSpacing;
        }
        const copy = t.cloneNode(true) as HTMLElement;
        copy.removeAttribute("id");
        copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        copy.style.visibility = "visible";
        copy.style.width = `${r.width}px`;
        copy.style.height = `${r.height}px`;
        copy.style.margin = "0";
        copy.style.boxSizing = "border-box";
        box.append(copy);
        frag.append(box);
        const cx = x + (col + 0.5) * tw;
        const cy = y + (row + 0.5) * th;
        tiles.push({ el: box, cx, cy, r0: Math.hypot(cx - ox, cy - oy), a0: Math.atan2(cy - oy, cx - ox), q: 0 });
      }
    }
  });
  const far = Math.max(1, ...tiles.map((t) => t.r0));
  for (const t of tiles) t.q = t.r0 / far;

  // The hole: a dark core with a thin bright rim, and a ring for the shockwave.
  const unit = Math.max(9, Math.min(17, Math.min(...rects.map((r) => r.height)) * 0.2));
  const core = document.createElement("div");
  core.style.cssText = `position:absolute;left:${ox - unit}px;top:${oy - unit}px;width:${unit * 2}px;height:${unit * 2}px;border-radius:50%;transform:scale(0);will-change:transform`;
  core.className = "bg-black shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_45%,transparent),0_0_18px_6px_color-mix(in_srgb,var(--primary)_30%,transparent)]";
  const ring = document.createElement("div");
  ring.style.cssText = `position:absolute;left:${ox - unit}px;top:${oy - unit}px;width:${unit * 2}px;height:${unit * 2}px;border-radius:50%;opacity:0;transform:scale(0.5);will-change:transform,opacity`;
  ring.className = "border-[1.5px] border-foreground/35";
  overlay.append(frag, core, ring);

  // Items around the hole lean toward it while it is open.
  const set = new Set<Element>(targets);
  const neighbours: { el: HTMLElement; dx: number; dy: number; was: string }[] = [];
  for (const p of new Set(targets.map((t) => t.parentElement))) {
    for (const n of Array.from(p?.children ?? [])) {
      if (set.has(n) || !(n instanceof HTMLElement)) continue;
      const b = n.getBoundingClientRect();
      const nx = b.left + b.width / 2 - left - ox;
      const ny = b.top + b.height / 2 - top - oy;
      const d = Math.hypot(nx, ny) || 1;
      const pull = Math.min(9, 1200 / (d + 80));
      neighbours.push({ el: n, dx: (-nx / d) * pull, dy: (-ny / d) * pull, was: n.style.translate });
    }
  }

  hide(targets, true);
  const duration = Math.max(0.3, options.duration ?? 1.1) * 1000 * (out ? 1 : 0.85);
  const span = out ? 1.18 : 1.05;

  return new Promise<void>((resolve) => {
    let raf = 0;
    let t0 = 0;
    const finish = () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", finish);
      for (const tl of tiles) tl.el.remove();
      core.remove();
      ring.remove();
      for (const n of neighbours) n.el.style.translate = n.was;
      if (!out) hide(targets, false);
      resolve();
    };
    document.addEventListener("visibilitychange", finish);
    const frame = (now: number) => {
      if (!alive()) return finish();
      t0 ||= now;
      const u = (now - t0) / duration;
      // Tiles: a log spiral in; each tile starts later the farther it is, so the near edge leads.
      for (const tl of tiles) {
        const v = out ? clamp01((u - (0.04 + tl.q * 0.38)) / 0.5) : 1 - clamp01((u - (0.1 + (1 - tl.q) * 0.32)) / 0.5);
        const e = Math.pow(v, 2.1);
        const r = tl.r0 * (1 - e);
        const a = tl.a0 + 2.4 * e * (1 + 0.4 * (1 - tl.q));
        const x = ox + r * Math.cos(a) - tl.cx;
        const y = oy + r * Math.sin(a) - tl.cy;
        const s = Math.max(0.03, 1 - Math.pow(e, 0.8) * 0.97);
        tl.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(a - tl.a0).toFixed(3)}rad) scale(${s.toFixed(3)})`;
        tl.el.style.opacity = e > 0.82 ? String(Math.max(0, (1 - e) / 0.18)) : "1";
      }
      // The hole: open with an overshoot, swell while feeding, collapse.
      let k: number;
      if (u < 0.14) k = 1.18 * easeOut(u / 0.14);
      else if (u < 0.24) k = 1.18 - 0.18 * easeOut((u - 0.14) / 0.1);
      else if (u < 0.84) k = 1 + 0.25 * ((u - 0.24) / 0.6);
      else k = 1.25 * (1 - easeOut(clamp01((u - 0.84) / 0.1)));
      core.style.transform = `scale(${Math.max(0, k).toFixed(3)})`;
      if (out) {
        const w = clamp01((u - 0.9) / 0.28);
        ring.style.opacity = w > 0 ? String(0.6 * (1 - w)) : "0";
        ring.style.transform = `scale(${(0.5 + 5 * easeOut(w)).toFixed(3)})`;
      }
      const g = Math.sin(Math.PI * clamp01(u / 0.95));
      for (const n of neighbours) n.el.style.translate = `${(n.dx * g).toFixed(2)}px ${(n.dy * g).toFixed(2)}px`;
      if (u >= span) return finish();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}

export function BlackHole({ children, ref, className, style }: BlackHoleProps) {
  const root = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useImperativeHandle(ref, () => {
    const enqueue = (targets: Element[], options: BlackHoleRunOptions | undefined, out: boolean) => {
      // restore hides its items right away, before the queue reaches it, so they never flash in place.
      if (!out) hide(targets.filter((t): t is HTMLElement => t instanceof HTMLElement), true);
      const next = queue.current.then(() => {
        const r = root.current;
        const o = overlay.current;
        if (!r || !o) {
          hide(targets.filter((t): t is HTMLElement => t instanceof HTMLElement), out);
          return;
        }
        return play(r, o, targets, options ?? {}, out, () => alive.current);
      });
      queue.current = next.catch(() => undefined);
      return next;
    };
    return { vanish: (targets, options) => enqueue(targets, options, true), restore: (targets, options) => enqueue(targets, options, false) };
  }, []);

  return (
    <div ref={root} data-slot="black-hole" className={cn("relative", className)} style={style}>
      {children}
      <div ref={overlay} aria-hidden inert className="pointer-events-none absolute inset-0 z-10 overflow-visible" />
    </div>
  );
}
