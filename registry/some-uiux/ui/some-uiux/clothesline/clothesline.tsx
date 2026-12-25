"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="clothesline" type="ui" title="Clothesline" description="Photo prints pegged to a line that drifts past. Pull it and every print swings behind your hand, let go and it runs on, stop and they settle. Buttons bring the next print, pause the line and do everything a pull does; a short set can hang still. Rests off screen and with reduced motion." */
/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/clothesline.tsx at 61a0bf1.
   Rewritten for some-uiux: photos with captions as a real list, one peg each so they swing about it, buttons for every
   pull, a line that can end, throws, and focus that brings its photo into view. */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { projectThrow, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { useLive } from "../illustrations/use-in-view";
import { copiesFor, isStill, sagAt, swing as swingBy, wrapAt, type Hung } from "./clothesline-physics";

export interface HungPhoto {
  id: string;
  src: string;
  alt: string;
  /** The file's own size: the print keeps its shape. */
  width: number;
  height: number;
  /** Written on the white under the picture. */
  caption?: ReactNode;
}

export interface ClotheslineProps {
  photos: readonly HungPhoto[];
  /** Names the line for screen readers. */
  label: string;
  /** Pressing a photo. Without it the photos are plain pictures. */
  onSelect?: (photo: HungPhoto, index: number) => void;
  /** Pixels a second the line moves by itself; negative runs the other way, 0 holds it still. Default 22. */
  speed?: number;
  /** Start again after the last photo. Off, the line ends there, and a set that fits hangs centred. Default true. */
  loop?: boolean;
  /** Start paused. */
  defaultPaused?: boolean;
  /** Height of the pictures in px. Default 180. */
  photoHeight?: number;
  /** Space between prints in px. Default 36. */
  gap?: number;
  /** How far the line hangs down in the middle, in px. Default 26. */
  sag?: number;
  /** How freely the prints swing, 0 to 2. Default 1. */
  swing?: number;
  /** The buttons under the line. Leave them on unless the page has its own way to move it. Default true. */
  controls?: boolean;
  className?: string;
}

const TOP = 26;
/** The white border of a print, in px, and the strip a caption gets. */
const EDGE = 8;
const FOOT = 34;
const BUTTON = cn("grid size-9 cursor-pointer place-items-center rounded-full border bg-background text-foreground transition-colors hover:bg-muted aria-disabled:cursor-default aria-disabled:text-muted-foreground/60 aria-disabled:hover:bg-background pointer-coarse:size-11", focusRing);
const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;
const TILT = [-1.6, 1.1, -0.5, 1.8, -1.2, 0.6];

export function Clothesline({ photos, label, onSelect, speed = 22, loop = true, defaultPaused = false, photoHeight = 180, gap = 36, sag = 26, swing = 1, controls = true, className }: ClotheslineProps) {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(defaultPaused);
  const { live, reduced } = useLive(root);
  const [width, setWidth] = useState(0);
  const [ends, setEnds] = useState({ start: true, end: false });
  const [said, setSaid] = useState("");

  const n = photos.length;
  const sizes = photos.map((p) => ({ w: Math.round((photoHeight * p.width) / p.height) + EDGE * 2, h: photoHeight + (p.caption ? EDGE + FOOT : EDGE * 2) }));
  const lap = sizes.reduce((sum, s) => sum + s.w + gap, 0);
  const widest = Math.max(0, ...sizes.map((s) => s.w));
  const tallest = Math.max(0, ...sizes.map((s) => s.h));
  // Until the line is measured, enough for a phone; more are hung before the first paint in the browser.
  const copies = loop ? copiesFor(width || 400, lap, widest) : 1;
  const homes: number[] = [];
  sizes.reduce((at, s) => {
    homes.push(at + s.w / 2);
    return at + s.w + gap;
  }, 0);

  const st = useRef({ at: 0, v: 0, goal: null as number | null, held: -1, x: 0, pull: 0, moved: false, over: false, inside: false, time: 0, hung: [] as Hung[], samples: [] as { x: number; t: number }[], raf: 0, last: 0, placed: false });
  const now = { lap, width, homes, sizes, copies, loop, speed, paused, sag, swing, gap, reduced, live, n, widest };
  const p = useRef(now);

  /** The furthest the line goes either way when it does not loop. */
  const bounds = (c: typeof now) => {
    const all = c.lap - c.gap;
    const room = 20;
    const free = c.width - all - room * 2;
    return free >= 0 ? { max: room + free / 2, min: room + free / 2 } : { max: room, min: c.width - room - all };
  };

  const draw = () => {
    const s = st.current;
    const c = p.current;
    const items = row.current?.children;
    if (!items || !c.width) return;
    line.current?.setAttribute("d", `M0 ${TOP}Q${c.width / 2} ${TOP + c.sag * 2} ${c.width} ${TOP}`);
    const full = c.lap * c.copies;
    let at = s.at;
    if (!c.loop) {
      const b = bounds(c);
      at = at > b.max ? b.max + rubberBand(at - b.max) : at < b.min ? b.min - rubberBand(b.min - at) : at;
    }
    for (let i = 0; i < items.length; i++) {
      const k = i % c.n;
      const home = (c.homes[k] ?? 0) + Math.floor(i / c.n) * c.lap;
      const x = c.loop ? wrapAt(home + at, full, c.widest / 2 + 20) : home + at;
      const lean = (s.hung[i]?.angle ?? 0) + ((TILT[k % TILT.length] ?? 0) * Math.PI) / 180;
      (items[i] as HTMLElement).style.transform = `translate3d(${(x - (c.sizes[k]?.w ?? 0) / 2).toFixed(2)}px, ${(TOP + sagAt(x, c.width, c.sag)).toFixed(2)}px, 0) rotate(${lean.toFixed(4)}rad)`;
    }
  };
  const tellEnds = () => {
    const s = st.current;
    const c = p.current;
    if (c.loop) return;
    const b = bounds(c);
    const at = s.goal ?? s.at;
    const next = { start: at >= b.max - 1, end: at <= b.min + 1 };
    setEnds((e) => (e.start === next.start && e.end === next.end ? e : next));
  };

  const tick = (t: number) => {
    const s = st.current;
    const c = p.current;
    s.raf = 0;
    // The first frame after a rest only starts the clock.
    const dt = s.last ? Math.min(0.05, Math.max(0, (t - s.last) / 1000)) : 0;
    s.last = t;
    const before = s.v;
    const held = s.held >= 0 && s.moved;
    if (held) {
      s.v += ((dt ? s.pull / dt : 0) - s.v) * (1 - Math.exp(-22 * dt));
      s.at += s.pull;
      s.pull = 0;
    } else if (s.goal !== null) {
      // On the way to a photo: a firm glide that starts at the speed it already has.
      s.v += ((s.goal - s.at) * 70 - s.v * 15) * dt;
      s.at += s.v * dt;
      if (Math.abs(s.goal - s.at) < 0.4 && Math.abs(s.v) < 4) {
        s.at = s.goal;
        s.goal = null;
        s.v = 0;
      }
    } else {
      const want = c.paused || s.over || s.inside || !c.loop ? 0 : c.speed;
      s.v += (want - s.v) * (1 - Math.exp(-dt * 3));
      if (Math.abs(want - s.v) < 0.05) s.v = want;
      s.at += s.v * dt;
    }
    s.time += dt;
    const jerk = dt ? Math.max(-5200, Math.min(5200, (s.v - before) / dt)) : 0;
    let busy = held || s.goal !== null || s.v !== 0;
    for (let i = 0; i < c.n * c.copies; i++) {
      const h = (s.hung[i] ??= { angle: 0, turn: 0 });
      // The peg goes with the line and the foot of the print lags behind it.
      swingBy(h, dt, jerk * c.swing, Math.abs(s.v) > 1 ? Math.sin(s.time * 1.9 + i * 1.3) * 0.3 * c.swing : 0, c.sizes[i % c.n]?.h ?? 200);
      if (isStill(h)) h.angle = h.turn = 0;
      else busy = true;
    }
    draw();
    if ((busy || !dt) && c.live) s.raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    const s = st.current;
    if (p.current.reduced) return draw();
    if (s.raf || !p.current.live) return;
    s.last = 0;
    s.raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    const s = st.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
  };

  useLayoutEffect(() => {
    const s = st.current;
    p.current = now;
    if (!width) return;
    if (!loop) {
      const b = bounds(now);
      s.at = s.placed ? Math.min(b.max, Math.max(b.min, s.at)) : b.max;
      if (s.goal !== null) s.goal = Math.min(b.max, Math.max(b.min, s.goal));
    } else if (!s.placed) s.at = 20;
    s.placed = true;
    if (reduced) {
      stop();
      if (s.goal !== null) s.at = s.goal;
      s.goal = null;
      s.v = 0;
      s.hung = [];
    }
    if (!live) stop();
    draw();
    tellEnds();
    wake();
  });
  useEffect(() => {
    const s = st.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);
  // The line is only there with photos on it, which can come after mount.
  const drawn = n > 0;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);

  const drifting = loop && speed !== 0 && !reduced;
  /** Everything hangs in view and there is nowhere to go. */
  const fits = !loop && ends.start && ends.end;

  const goTo = (at: number) => {
    const s = st.current;
    const c = p.current;
    const b = bounds(c);
    s.goal = c.loop ? at : Math.min(b.max, Math.max(b.min, at));
    if (c.reduced) {
      s.at = s.goal;
      s.goal = null;
    }
    tellEnds();
    wake();
  };
  /** The photo nearest the middle once the line has come to rest, and where it hangs. */
  const middle = (from: number) => {
    const c = p.current;
    let best = { i: 0, x: Infinity };
    for (let i = 0; i < c.n * c.copies; i++) {
      const raw = (c.homes[i % c.n] ?? 0) + Math.floor(i / c.n) * c.lap + from;
      const x = c.loop ? wrapAt(raw, c.lap * c.copies, c.widest / 2 + 20) : raw;
      if (Math.abs(x - c.width / 2) < Math.abs(best.x - c.width / 2)) best = { i: i % c.n, x };
    }
    return best;
  };
  const step = (d: 1 | -1) => {
    const s = st.current;
    const c = p.current;
    const from = s.goal ?? s.at;
    const m = middle(from);
    const to = m.i + d;
    if (!c.loop) {
      // From an end, the photo in the middle may be several in: always move by at least part of a print.
      if (d === 1 ? ends.end : ends.start) return;
    }
    const k = (to + c.n) % c.n;
    const gapWide = (c.sizes[m.i]!.w + c.sizes[k]!.w) / 2 + c.gap;
    goTo(from + (c.width / 2 - m.x) - d * gapWide);
    // Asked for, so it stays: the line does not drift off with it.
    if (drifting) setPaused(true);
    const photo = photos[c.loop ? k : Math.min(c.n - 1, Math.max(0, to))];
    if (photo) setSaid(photo.alt);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    const s = st.current;
    if (e.button || s.held >= 0) return;
    s.held = e.pointerId;
    s.x = e.clientX;
    s.moved = false;
    s.pull = 0;
    s.samples = [{ x: e.clientX, t: e.timeStamp }];
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = st.current;
    if (s.held !== e.pointerId) return;
    if (!s.moved) {
      // Pressed near the edge and let go outside: that release never came here.
      if (!e.buttons) return void (s.held = -1);
      if (Math.abs(e.clientX - s.x) < 5) return;
      // Taken only once it moves, so a plain press still reaches the photo.
      e.currentTarget.setPointerCapture(e.pointerId);
      s.moved = true;
      s.goal = null;
      s.x = e.clientX;
    }
    s.pull += e.clientX - s.x;
    s.x = e.clientX;
    s.samples.push({ x: e.clientX, t: e.timeStamp });
    if (s.samples.length > 8) s.samples.shift();
    if (p.current.reduced) {
      s.at += s.pull;
      s.pull = 0;
    }
    wake();
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = st.current;
    if (s.held !== e.pointerId) return;
    s.held = -1;
    if (!s.moved) return;
    // Only the press that ends this pull is swallowed, not the next one.
    window.setTimeout(() => (s.moved = false));
    s.at += s.pull;
    s.pull = 0;
    const v = p.current.reduced || e.type === "pointercancel" ? 0 : releaseVelocity(s.samples, e.timeStamp);
    if (Math.abs(v) > 0.15 || !loop) goTo(s.at + projectThrow(v, 0.996));
    else wake();
  };

  const onFocus = (e: { target: EventTarget }) => {
    const s = st.current;
    const item = (e.target as HTMLElement).closest<HTMLElement>("[data-photo]");
    if (!item || !(e.target as HTMLElement).matches(":focus-visible")) return;
    s.inside = true;
    // Its own print may be out of sight: bring that one, not a copy.
    const i = Number(item.dataset.photo);
    const c = p.current;
    const from = s.goal ?? s.at;
    const raw = (c.homes[i] ?? 0) + from;
    const x = c.loop ? wrapAt(raw, c.lap * c.copies, c.widest / 2 + 20) : raw;
    const half = (c.sizes[i]?.w ?? 0) / 2 + 12;
    if (x < half || x > c.width - half) goTo(from + c.width / 2 - x);
    wake();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const on = (e.target as HTMLElement).closest<HTMLElement>("[data-photo]");
    if (!on || !onSelect) return step(d);
    const to = Number(on.dataset.photo) + d;
    const k = loop ? (to + n) % n : Math.min(n - 1, Math.max(0, to));
    row.current?.children[k]?.querySelector<HTMLElement>("button")?.focus();
  };

  if (!n) return null;
  return (
    // The line runs left to right whatever the page does, and so do its buttons.
    <div role="group" aria-label={label} dir="ltr" data-slot="clothesline" className={cn("w-full", className)} onKeyDown={onKeyDown}>
      <div
        ref={root}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerEnter={(e) => {
          st.current.over = e.pointerType === "mouse";
          wake();
        }}
        onPointerLeave={() => {
          st.current.over = false;
          wake();
        }}
        // A pull that ends on a photo is not a press.
        onClickCapture={(e) => {
          if (!st.current.moved) return;
          st.current.moved = false;
          e.stopPropagation();
          e.preventDefault();
        }}
        onFocus={onFocus}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          st.current.inside = false;
          wake();
        }}
        onDragStart={(e) => e.preventDefault()}
        className="relative w-full cursor-grab touch-pan-y overflow-x-clip overflow-y-visible select-none active:cursor-grabbing"
        style={{ height: TOP + sag + tallest + 26 }}
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <path ref={line} fill="none" stroke="color-mix(in oklab, var(--foreground) 45%, var(--background))" strokeWidth="1.75" />
        </svg>
        <div ref={row} role="list">
          {Array.from({ length: copies }, (_, copy) =>
            photos.map((photo, i) => {
              const size = sizes[i]!;
              const print = (
                <>
                  <img src={photo.src} alt={copy || onSelect ? "" : photo.alt} width={photo.width} height={photo.height} draggable={false} className="block w-full bg-black/5 object-cover" style={{ height: photoHeight }} />
                  {photo.caption ? (
                    <span className="flex items-center justify-center overflow-hidden text-center text-[12.5px] leading-tight text-neutral-800" style={{ height: FOOT }}>
                      <span className="truncate">{photo.caption}</span>
                    </span>
                  ) : null}
                </>
              );
              // The white of a print is paper in either theme.
              const paper = "block w-full bg-[#fdfcf9] text-start shadow-[0_1px_1px_rgb(0_0_0/0.18),0_8px_20px_-8px_rgb(0_0_0/0.35)] dark:bg-[#e9e6df]";
              const pad: CSSProperties = { padding: EDGE, paddingBottom: photo.caption ? 0 : EDGE, height: size.h };
              return (
                <div
                  key={`${copy}-${photo.id}`}
                  role={copy ? undefined : "listitem"}
                  aria-hidden={copy > 0 || undefined}
                  data-photo={i}
                  className="absolute top-0 left-0 origin-top will-change-transform has-focus-visible:z-10"
                  // Before the script runs the first photos already hang in a row.
                  style={{ width: size.w, transform: `translate3d(${(20 + homes[i]! + copy * lap - size.w / 2).toFixed(1)}px, ${TOP + sag / 2}px, 0)` }}
                >
                  {onSelect ? (
                    <button type="button" tabIndex={copy ? -1 : undefined} aria-label={photo.alt} onClick={() => onSelect(photo, i)} className={cn(paper, "cursor-pointer", focusRing)} style={pad}>
                      {print}
                    </button>
                  ) : (
                    <div className={paper} style={pad}>
                      {print}
                    </div>
                  )}
                  <span aria-hidden="true" className="absolute -top-2 left-1/2 h-6 w-[9px] -translate-x-1/2 rounded-[2px] bg-[linear-gradient(90deg,#e3bd86,#cf9f62_55%,#b5834a)] shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
                    <span className="absolute inset-x-[-1px] top-[9px] h-[3px] rounded-full bg-[#8b8f94]" />
                    <span className="absolute inset-x-[4px] top-[13px] bottom-0 bg-black/20" />
                  </span>
                </div>
              );
            }),
          )}
        </div>
      </div>
      {controls && !fits ? (
        <div className="mt-2 flex items-center justify-center gap-2">
          <button type="button" aria-label="Previous photo" aria-disabled={(!loop && ends.start) || undefined} onClick={() => step(-1)} className={BUTTON}>
            <svg {...G}>
              <path d="M9.75 3.5 5.25 8l4.5 4.5" />
            </svg>
          </button>
          {drifting ? (
            <button type="button" aria-label={paused ? "Let the line run" : "Stop the line"} onClick={() => setPaused(!paused)} className={BUTTON}>
              <svg {...G}>{paused ? <path d="M5.5 3.6v8.8L12.5 8z" fill="currentColor" /> : <path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth="2.4" />}</svg>
            </button>
          ) : null}
          <button type="button" aria-label="Next photo" aria-disabled={(!loop && ends.end) || undefined} onClick={() => step(1)} className={BUTTON}>
            <svg {...G}>
              <path d="M6.25 3.5 10.75 8l-4.5 4.5" />
            </svg>
          </button>
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default Clothesline;
