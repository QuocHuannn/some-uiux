"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="pixel-shove" type="ui" title="Pixel Shove" description="A picture you can push about in hard-edged blocks. The pointer takes the blocks under it along, a press throws them outward, and each springs home at its own pace with a slight colour split. It can rest in a shoved pose. Without WebGL2 it is the plain picture." */

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from "react";
import { cn, layoutScale } from "@/lib/some-uiux/utils";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderStatus } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { coverFit, SHOVE_FRAGMENT, ShoveGrid, type Shove, type ShoveLook } from "./shove-grid";

export type { Shove } from "./shove-grid";

/** Pushes from your own code: a button that did its job, a new picture. Nothing happens under reduced motion. */
export interface PixelShoveHandle {
  /** Throws the blocks outward from a point, in shares of the picture. Default the middle. */
  burst: (x?: number, y?: number, force?: number) => void;
  /** Pushes them along a line. */
  stroke: (from: readonly [number, number], to: readonly [number, number]) => void;
}

export interface PixelShoveProps {
  src: string;
  /** Describes the picture. Empty for a purely decorative one. */
  alt: string;
  srcSet?: string;
  sizes?: string;
  /** `eager` for a picture at the top of the page. Default `lazy`. */
  loading?: "lazy" | "eager";
  /** Which part stays in view when the box crops the picture, 0 to 1 on each axis. Default [0.5, 0.5]. */
  focalPoint?: readonly [x: number, y: number];
  /** Side of a block, px. Default 24. */
  cell?: number;
  /** How far around the pointer blocks are taken along, in blocks. Default 5. */
  reach?: number;
  /** How hard it pushes, 0 to 2. Default 1. */
  strength?: number;
  /** The farthest a block goes, px. Default four blocks. */
  maxShift?: number;
  /** How far the colours come apart in a pushed block, 0 to 0.5. Default 0.05. */
  split?: number;
  /** How the picture rests: pushes that are already done, in shares of it. Default none, the whole picture. */
  pose?: readonly Shove[];
  /** The pointer does nothing; `pose` and the handle still work. */
  disabled?: boolean;
  /** Size and corners go here. Default a 3:2 box. */
  className?: string;
  style?: CSSProperties;
  /** Content over the picture. It stays where it is. */
  children?: ReactNode;
  ref?: Ref<PixelShoveHandle>;
}

const NO_POSE: readonly Shove[] = [];
const MIPMAPS = ["u_photo"];
/** Larger pictures are drawn smaller before they go to the graphics card. */
const MAX_TEXTURE = 4096;
/** How long a picture at rest keeps its graphics context after the last touch, ms. */
const KEEP = 6000;
/** A push that waited longer than this for the picture is dropped: nobody remembers it, ms. */
const STALE = 1200;
const PRESSABLE = "a, button, input, select, textarea, label, summary, [role=button], [contenteditable]";
const num = (v: number | undefined, lo: number, hi: number, fallback: number) => (v !== undefined && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);

interface Loaded {
  src: string;
  photo: HTMLImageElement | HTMLCanvasElement;
  ratio: number;
}

async function loadPhoto(src: string): Promise<Loaded> {
  const img = new Image();
  // Pictures on another domain need its permission (CORS) before a shader may read them.
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) throw new Error("empty");
  const k = MAX_TEXTURE / Math.max(w, h);
  if (k >= 1) return { src, photo: img, ratio: w / h };
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  cv.getContext("2d")?.drawImage(img, 0, 0, cv.width, cv.height);
  return { src, photo: cv, ratio: w / h };
}

/**
 * PixelShove: the real <img> is always in the page. A shader over it draws only the blocks that are out of place, so the
 * rest of the picture is the browser's own. It is set up at the first touch, runs while blocks move, and goes away again.
 */
export function PixelShove({
  src,
  alt,
  srcSet,
  sizes,
  loading = "lazy",
  focalPoint = [0.5, 0.5],
  cell = 24,
  reach = 5,
  strength = 1,
  maxShift,
  split = 0.05,
  pose = NO_POSE,
  disabled = false,
  className,
  style,
  children,
  ref,
}: PixelShoveProps) {
  const root = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [near, setNear] = useState(false);
  const [touched, setTouched] = useState(false);
  /** The file the browser picked and has shown. */
  const [shown, setShown] = useState("");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");

  const fx = num(focalPoint[0], 0, 1, 0.5);
  const fy = num(focalPoint[1], 0, 1, 0.5);
  const side = num(cell, 6, 200, 24);
  const poseKey = JSON.stringify(pose);
  const look = useMemo<ShoveLook>(
    () => ({ cell: side, reach: num(reach, 1, 20, 5), strength: num(strength, 0, 2, 1), limit: num(maxShift, 1, 800, side * 4), pose: JSON.parse(poseKey) as Shove[] }),
    [side, reach, strength, maxShift, poseKey],
  );
  const posed = look.pose.length > 0;

  const [grid] = useState(() => new ShoveGrid());
  const wanted = near && (posed || (touched && !reduced));
  const ready = wanted && loaded && loaded.src === shown ? loaded : null;
  const drawn = ready !== null && status === "ready";

  const live = useRef({ raf: 0, last: 0, keep: 0, can: false, hold: false, inside: false, waiting: null as { run: (g: ShoveGrid) => void; since: number } | null });
  /** The pointer, where the window has it: a page that scrolls under it does not push. */
  const hand = useRef<{ id: number; x: number; y: number; x0: number; y0: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The <img> may have loaded before React was there, and `srcSet` may bring another file after a resize.
  const readShown = useCallback(() => {
    const img = image.current;
    setShown(img?.complete && img.naturalWidth ? img.currentSrc || img.src : "");
  }, []);
  useLayoutEffect(readShown, [readShown, src, srcSet, sizes]);

  const have = loaded?.src === shown;
  useEffect(() => {
    if (!wanted || have || !shown) return;
    let on = true;
    loadPhoto(shown).then(
      (l) => on && setLoaded(l),
      () => {
        // Not allowed, or not a picture a shader can read: the plain one stays.
      },
    );
    return () => {
      on = false;
    };
  }, [wanted, have, shown]);

  const wake = useCallback(() => {
    const l = live.current;
    if (l.raf || !l.can) return;
    window.clearTimeout(l.keep);
    l.last = performance.now();
    const tick = (now: number) => {
      l.raf = 0;
      const busy = grid.step(Math.min(0.05, Math.max(0, now - l.last) / 1000));
      l.last = now;
      shader.current?.render();
      if (busy && l.can) l.raf = requestAnimationFrame(tick);
      else if (!busy) l.keep = window.setTimeout(() => !l.inside && setTouched(false), KEEP);
    };
    l.raf = requestAnimationFrame(tick);
  }, [grid]);

  // Movement needs a drawn picture, a visible tab and someone who has not asked for stillness.
  useEffect(() => {
    const l = live.current;
    l.can = drawn && visible && !reduced;
    if (l.can) {
      const w = l.waiting;
      l.waiting = null;
      if (w && performance.now() - w.since < STALE) w.run(grid);
      wake();
    } else {
      cancelAnimationFrame(l.raf);
      l.raf = 0;
    }
  }, [drawn, visible, reduced, grid, wake]);
  useEffect(() => {
    const l = live.current;
    return () => {
      cancelAnimationFrame(l.raf);
      l.raf = 0;
      window.clearTimeout(l.keep);
    };
  }, []);

  // A new look shows at once; the grid is laid out again in the draw.
  useEffect(() => {
    shader.current?.render();
  }, [look]);
  // Blocks that were under way when stillness was asked for go to their rest.
  useEffect(() => {
    if (!reduced) return;
    while (grid.step(0.05));
    shader.current?.render();
  }, [reduced, grid]);

  const push = useCallback(
    (run: (g: ShoveGrid) => void) => {
      if (reduced) return;
      const l = live.current;
      if (l.can) {
        run(grid);
        wake();
      } else {
        l.waiting = { run, since: performance.now() };
        setTouched(true);
      }
    },
    [grid, wake, reduced],
  );
  useImperativeHandle(
    ref,
    () => ({
      burst: (x = 0.5, y = 0.5, force = 1) => push((g) => g.burst(x * g.w, y * g.h, force)),
      stroke: (from, to) => push((g) => g.stroke(from[0] * g.w, from[1] * g.h, to[0] * g.w, to[1] * g.h)),
    }),
    [push],
  );

  /** A way in the window, as a line in the picture. */
  const line = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => {
    const el = root.current;
    if (!el) return [0, 0, 0, 0];
    const r = el.getBoundingClientRect();
    const s = layoutScale(el);
    const x = (v: number) => (v - r.left) / s.x - el.clientLeft;
    const y = (v: number) => (v - r.top) / s.y - el.clientTop;
    return [x(x0), y(y0), x(x1), y(y1)];
  };
  const burstAt = (cx: number, cy: number) => {
    const [x, y] = line(cx, cy, cx, cy);
    push((g) => g.burst(x, y));
  };
  const active = !disabled && !reduced;
  const onPointerEnter = () => {
    live.current.inside = true;
    if (active) setTouched(true);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!active || !e.isPrimary || e.button !== 0) return;
    const { clientX: x, clientY: y } = e;
    hand.current = { id: e.pointerId, x, y, x0: x, y0: y, moved: false };
    // A finger may be about to scroll: a tap throws when it lifts. A press on a control is for the control.
    if (e.pointerType === "touch") setTouched(true);
    else if (!(e.target as Element).closest?.(PRESSABLE)) burstAt(x, y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!active || !e.isPrimary) return;
    const h = hand.current;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const c of all.length ? all : [e.nativeEvent]) {
      const { clientX: x, clientY: y } = c;
      const from = hand.current;
      if (!from || from.id !== e.pointerId) {
        hand.current = { id: e.pointerId, x, y, x0: x, y0: y, moved: false };
        continue;
      }
      if (live.current.can) grid.stroke(...line(from.x, from.y, x, y));
      from.x = x;
      from.y = y;
      from.moved ||= Math.hypot(x - from.x0, y - from.y0) > 8;
    }
    if (h) wake();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const h = hand.current;
    if (e.pointerType !== "touch") return;
    hand.current = null;
    live.current.inside = false;
    if (active && h?.id === e.pointerId && !h.moved && !(e.target as Element).closest?.(PRESSABLE)) burstAt(h.x, h.y);
  };
  const onPointerLeave = () => {
    hand.current = null;
    live.current.inside = false;
    wake();
  };

  const uniforms = useMemo(() => ready && { u_photo: ready.photo, u_grid: grid.pixels, u_split: num(split, 0, 0.5, 0.05) }, [ready, grid, split]);
  const onFrame = (f: ShaderFrame) => {
    const w = f.width / f.pixelRatio;
    const h = f.height / f.pixelRatio;
    grid.fit(w, h, look);
    f.setUniforms({
      u_grid: grid.pixels,
      u_cells: [grid.cols, grid.rows],
      u_gridAt: [grid.left, grid.top],
      u_cell: look.cell,
      u_limit: look.limit,
      u_crop: coverFit(ready?.ratio ?? 1, w / h, [fx, fy]),
    });
  };
  useEffect(() => {
    shader.current?.render();
  }, [fx, fy]);

  return (
    <div
      ref={root}
      data-su-pixel-shove=""
      data-state={drawn ? "blocks" : "plain"}
      onPointerEnter={onPointerEnter}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerLeave}
      onPointerLeave={onPointerLeave}
      className={cn("relative isolate aspect-[3/2] w-full overflow-hidden rounded-xl bg-muted", active && "touch-pan-y touch-pinch-zoom", className)}
      style={style}
    >
      <img
        ref={image}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={loading}
        draggable={false}
        onLoad={readShown}
        onError={() => setShown("")}
        className="absolute inset-0 size-full object-cover select-none"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
      />
      {uniforms ? (
        <ShaderCanvas ref={shader} fragment={SHOVE_FRAGMENT} uniforms={uniforms} mipmaps={MIPMAPS} speed={0} maxDpr={3} maxPixelCount={5_000_000} onFrame={onFrame} onStatus={setStatus} className="pointer-events-none !absolute inset-0 print:hidden [&>div]:duration-0!" />
      ) : null}
      {children}
    </div>
  );
}

export default PixelShove;
