"use client";
/** @registry name="waterline-headline" type="ui" title="Waterline Headline" description="A headline standing in water. The surface crosses the letters: above it they are plain, below it they bend, take on the water's colour and are mirrored. It tilts and ripples as the pointer passes, and scrolling can flood or drain it. The headline is real text in any language, and the paragraph below it stays plain and readable." */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { cssColor, ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderStatus } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { HEADLINE, HEADLINE_DRAWN, headlineFrame, headlineInk, headlineScale, measureHeadline, paintHeadline, watchHeadline } from "@/components/ui/some-uiux/headline-core/headline-canvas";
import { RIPPLES, WATERLINE_FRAGMENT } from "./waterline-shader";

export interface WaterlineHeadlineProps {
  /** The headline: text, or text with simple inline tags. */
  title: ReactNode;
  /** The heading level. Default "h2". */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** How much of the headline is under water, 0 (none) to 1 (all of it). Changes glide. Left out, the surface crosses its last line. */
  level?: number;
  /** `rise`: the water climbs over the headline as it scrolls away. `fall`: it drains. Default `none`. */
  scroll?: "rise" | "fall" | "none";
  /** The water: a theme token, a CSS variable or any CSS colour. Default the theme's `--su-brand`, else "chart-1". */
  color?: string;
  /** How strongly the water is coloured, 0 to 1. Default 0.4. */
  strength?: number;
  /** The surface answers the pointer. Default true. */
  interactive?: boolean;
  /** Speed of the water; 0 holds it still. Default 1. */
  speed?: number;
  /** Holds the water still. */
  paused?: boolean;
  /** Classes for the headline: size, weight, alignment, colour. */
  titleClassName?: string;
  className?: string;
  style?: CSSProperties;
  /** What stands in the water under the headline: a paragraph, buttons. */
  children?: ReactNode;
}

/** A blurred headline is worse than a slower one: more pixels than a background gets, up to three per CSS px. */
const MAX_DPR = 3;
const MAX_PIXELS = 5_000_000;
const LEVEL: SpringConfig = { stiffness: 46, damping: 13 };
const TILT: SpringConfig = { stiffness: 90, damping: 11 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The nearest ancestor that scrolls up and down, or null for the page. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    if (/auto|scroll|overlay/.test(getComputedStyle(p).overflowY)) return p;
  }
  return null;
}

/**
 * WaterlineHeadline: the heading is laid out as ordinary HTML and painted into a mask the shader reads. Once the first
 * frame is up, the HTML letters turn transparent but keep their place, so they can still be selected, searched and read
 * aloud. Without WebGL2 the letters stay as they are, over a plain pool of colour.
 */
export function WaterlineHeadline({
  title,
  as: Tag = "h2",
  level,
  scroll = "none",
  color = "var(--su-brand, var(--chart-1))",
  strength = 0.4,
  interactive = true,
  speed = 1,
  paused = false,
  titleClassName,
  className,
  style,
  children,
}: WaterlineHeadlineProps) {
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const [near, setNear] = useState<boolean | null>(null);
  const [mask, setMask] = useState<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");
  const [forced, setForced] = useState(false);
  const [inset, setInset] = useState("0");
  // Whether marks or descenders stand out of the box. Not known before the letters are measured: then nothing is cut.
  const [over, setOver] = useState(true);
  // Off screen the box cuts again, or it could make the page a little longer until it is drawn.
  const open = over && near !== false;
  const tint = Number.isFinite(strength) ? clamp(strength, 0, 1) : 0.4;
  const still = paused || reduced || speed <= 0;
  const share = level !== undefined && Number.isFinite(level) ? clamp(level, 0, 1) : null;

  const water = useRef({
    ripples: Array.from({ length: RIPPLES }, () => [0, -99, 0, 0]),
    next: 0,
    level: { x: NaN, v: 0 },
    goal: 0,
    tilt: { x: 0, v: 0 },
    lean: 0,
    glint: 0.5,
    glintTo: 0.5,
    shine: 0,
    shineTo: 0,
    last: null as { x: number; t: number } | null,
    lastRipple: 0,
    time: 0,
    size: 80,
    drawn: 0,
  });
  const layout = useRef({ top: 0, bottom: 0, cross: 0, height: 0, flood: 0, over: [0, 0], corners: [0, 0, 0, 0] });
  const api = useRef({ aim: () => {} });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // With forced colours the system draws the text: leave it alone.
    const mq = matchMedia("(forced-colors: active)");
    const contrast = () => setForced(mq.matches);
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "240px" });
    io.observe(el);
    contrast();
    mq.addEventListener("change", contrast);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", contrast);
    };
  }, []);

  // Where the surface should be, from the headline's place, `level` and the scroll.
  useLayoutEffect(() => {
    api.current.aim = () => {
      const l = layout.current;
      const w = water.current;
      const rest = share === null ? l.cross : l.bottom - share * (l.bottom - l.top);
      const over = -12;
      const empty = l.height + 12;
      w.goal = scroll === "rise" ? rest + (over - rest) * l.flood : scroll === "fall" ? rest + (empty - rest) * l.flood : rest;
      // Water that is held still cannot glide: it shows a new level at once.
      if (Number.isNaN(w.level.x) || still) w.level = { x: w.goal, v: 0 };
      root.current?.style.setProperty("--su-waterline", `${w.goal.toFixed(1)}px`);
      shader.current?.render();
    };
    api.current.aim();
  }, [share, scroll, still]);

  // Measure and paint the letters whenever their layout changes.
  useEffect(() => {
    const el = root.current;
    const h = heading.current;
    if (!el || !h || !near || forced) return;
    const cv = document.createElement("canvas");
    let first = true;
    const measure = () => {
      const runs = measureHeadline(el, h);
      const w = water.current;
      const l = layout.current;
      const k = headlineScale(el);
      const box = el.getBoundingClientRect();
      const width = box.width / k;
      const height = box.height / k;
      if (!width || !height) return;
      const moved = l.height !== 0 && Math.abs(l.height - height) > 1;
      const last = runs[runs.length - 1];
      const size = Math.max(0, ...runs.map((r) => r.style.size));
      l.height = height;
      l.top = runs.length ? Math.min(...runs.map((r) => r.baseline - r.style.size * 0.74)) : 0;
      l.bottom = runs.length ? Math.max(...runs.map((r) => r.baseline + r.style.size * 0.06)) : height / 2;
      l.cross = last ? last.baseline - last.style.size * 0.27 : height / 2;
      w.size = size || 80;
      // Under water the letters sway.
      const sway = size * 0.07 + 1;
      const ink = headlineInk(runs);
      const over = [sway - ink.top, ink.bottom + sway - height].map((v) => (v > 0.5 ? Math.ceil(v) : 0));
      const out = over.some(Boolean);
      const own = headlineFrame(el);
      const f = out ? headlineFrame(el, { top: over[0] || undefined, bottom: over[1] || undefined }) : own;
      l.over = [f.dy - own.dy, f.height - own.height - f.dy + own.dy];
      const cs = getComputedStyle(el);
      l.corners = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((c) => Math.min(c.includes("%") ? (parseFloat(c) / 100) * width : parseFloat(c) || 0, width / 2, height / 2));
      // At once, or the new letters would be stretched over the old canvas for a frame.
      flushSync(() => {
        setInset(f.inset);
        setOver(out);
      });
      paintHeadline(cv, runs, f.width, f.height, Math.min(MAX_DPR, (devicePixelRatio || 1) * k), f.dx, f.dy);
      // A new layout is not a wave: the surface moves with the text at once.
      if (moved || first) w.level = { x: NaN, v: 0 };
      api.current.aim();
      if (first) setMask(cv);
      else shader.current?.setUniforms({ u_text: cv });
      first = false;
    };
    const stop = watchHeadline(el, h, measure);
    return () => {
      stop();
      setMask(null);
      setStatus("idle");
    };
  }, [near, forced]);

  useEffect(() => {
    const el = root.current;
    if (!el || !near || scroll === "none" || reduced) return;
    const l = layout.current;
    const water = api.current;
    const scroller = scrollerOf(el);
    const read = () => {
      const r = el.getBoundingClientRect();
      const top = r.top - (scroller ? scroller.getBoundingClientRect().top : 0);
      l.flood = clamp(-top / (r.height * 0.7 || 1), 0, 1);
      water.aim();
    };
    read();
    const target = scroller ?? window;
    target.addEventListener("scroll", read, { passive: true });
    return () => {
      target.removeEventListener("scroll", read);
      l.flood = 0;
      water.aim();
    };
  }, [near, scroll, reduced]);

  const onFrame = (f: ShaderFrame) => {
    const w = water.current;
    const dt = Math.min(64, f.dt);
    w.time = f.time;
    if (dt > 0) {
      w.level = stepSpring(w.level, w.goal, dt, LEVEL);
      w.tilt = stepSpring(w.tilt, w.lean, dt, TILT);
      w.lean *= Math.exp(-dt / 160);
      const ease = 1 - Math.exp(-dt / 130);
      w.glint += (w.glintTo - w.glint) * ease;
      w.shine += (w.shineTo - w.shine) * ease;
    }
    const width = f.width / f.pixelRatio;
    f.setUniforms({
      u_size: w.size,
      u_over: layout.current.over,
      u_corners: layout.current.corners,
      u_level: Number.isNaN(w.level.x) ? w.goal : w.level.x,
      u_tilt: w.tilt.x / Math.max(1, width),
      u_glint: [w.glint * width, w.shine],
      u_ripples: w.ripples.map((r) => [...r]),
    });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || still || status !== "ready") return;
    const w = water.current;
    const r = e.currentTarget.getBoundingClientRect();
    const k = e.currentTarget.offsetWidth ? r.width / e.currentTarget.offsetWidth : 1;
    const x = (e.clientX - r.left) / k;
    const y = (e.clientY - r.top) / k;
    const width = r.width / k;
    w.glintTo = x / width;
    w.shineTo = 1;
    const last = w.last;
    w.last = { x, t: e.timeStamp };
    if (!last || e.timeStamp - last.t > 120) return;
    const dx = x - last.x;
    w.lean = clamp(w.lean - dx * 0.35, -26, 26);
    const speedPx = Math.abs(dx) / Math.max(4, e.timeStamp - last.t);
    const reach = Math.exp(-Math.abs(y - w.level.x) / 90);
    if (e.timeStamp - w.lastRipple < 130 || speedPx * reach < 0.25) return;
    w.lastRipple = e.timeStamp;
    w.ripples[w.next] = [x, w.time, clamp(speedPx * reach * 0.8, 0.2, 1), 0];
    w.next = (w.next + 1) % RIPPLES;
  };
  const onPointerLeave = () => {
    water.current.last = null;
    water.current.shineTo = 0;
  };

  const uniforms = useMemo(() => mask && { u_text: mask, u_water: color, u_strength: tint, u_calm: 1 }, [mask, color, tint]);
  const drawn = !!mask && status === "ready";
  const flat = status === "unsupported" || status === "error";

  return (
    <div
      ref={root}
      data-su-waterline=""
      data-state={drawn ? "water" : flat ? "flat" : "text"}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerCancel={onPointerLeave}
      // Open, it keeps the size and the sides of a box that cuts.
      className={cn("relative isolate", open ? "flow-root min-h-0 min-w-0 overflow-x-clip" : "overflow-hidden", className)}
      style={style}
    >
      {/* Contained, so that a canvas larger than the box never makes anything scroll. */}
      {uniforms ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 [contain:layout]">
          <ShaderCanvas
            ref={shader}
            fragment={WATERLINE_FRAGMENT}
            uniforms={uniforms}
            speed={speed}
            paused={paused}
            frame={2400}
            maxDpr={MAX_DPR}
            maxPixelCount={MAX_PIXELS}
            onFrame={onFrame}
            onStatus={setStatus}
            className="pointer-events-none !absolute -z-10 print:hidden [&>div]:!duration-200"
            style={{ inset }}
          />
        </div>
      ) : null}
      {flat ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: `linear-gradient(transparent var(--su-waterline), color-mix(in srgb, ${cssColor(color)} ${Math.round(tint * 50)}%, transparent) var(--su-waterline), color-mix(in srgb, ${cssColor(color)} ${Math.round(tint * 100)}%, transparent))` }}
        />
      ) : null}
      <Tag
        ref={heading}
        data-su-waterline-title=""
        className={cn(
          "text-balance text-[clamp(2.75rem,11vw,7rem)] leading-[0.95] font-semibold tracking-[-0.045em] motion-safe:transition-[-webkit-text-fill-color] motion-safe:duration-200",
          HEADLINE,
          drawn && HEADLINE_DRAWN,
          drawn && open && "overflow-clip print:overflow-visible",
          titleClassName,
        )}
      >
        {title}
      </Tag>
      {children}
    </div>
  );
}

export default WaterlineHeadline;
