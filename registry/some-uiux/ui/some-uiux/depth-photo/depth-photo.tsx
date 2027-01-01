"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="depth-photo" type="ui" title="Depth Photo" description="One ordinary photo that has depth: near things slide past far ones as the pointer moves, as a finger drags, or as the page scrolls. Give it the photo and its depth map. Your own headline can sit between the foreground and the background. Without WebGL2 it is the plain photo." */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { isSettled, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";
import { usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShaderCanvas, type ShaderCanvasHandle, type ShaderFrame, type ShaderPixels, type ShaderStatus } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { coverRect, DEPTH_FRAGMENT, MAX_SHIFT, overscan, sharpenDepth } from "./depth-photo-gl";

export interface DepthPhotoProps {
  /** The photo. */
  src: string;
  /** Its depth map: a grey picture of the same shape, white near and black far. */
  depthSrc: string;
  /** Describes the photo. Empty for a purely decorative one. */
  alt: string;
  /** How far things slide, 0 (flat) to 1. Default 0.5. */
  strength?: number;
  /** The nearness that stays in place, 0 (the farthest point) to 1 (the nearest). Default 0.5. */
  pivot?: number;
  /**
   * What moves the view. `auto` (default): the pointer where there is one; on touch screens the page's scroll and a
   * sideways drag. `pointer`: pointer and drag only. `scroll`: scroll only. `none`: only `view`.
   */
  input?: "auto" | "pointer" | "scroll" | "none";
  /** Steer it yourself: where the viewer stands, -1 to 1 on each axis. While set, the other inputs rest. */
  view?: readonly [x: number, y: number];
  /** One small sway when the photo first comes into view, so people notice it has depth. Default true. */
  hint?: boolean;
  /** Content between the background and the foreground, such as a headline that passes behind an object. It moves a little: a shade in it should reach past the edges. */
  between?: ReactNode;
  /** How near `between` is, 0 to 1. Everything nearer covers it. Default 0.5. */
  betweenDepth?: number;
  /** Which part stays in view when the box crops the photo, 0 to 1 on each axis. Default [0.5, 0.5]. */
  focalPoint?: readonly [x: number, y: number];
  /** Shows the depth map instead of the photo, for checking a map you made. */
  showDepth?: boolean;
  /** `eager` for a photo at the top of the page. Default `lazy`. */
  loading?: "lazy" | "eager";
  /** Size and corners go here. Default a 3:2 box. */
  className?: string;
  style?: CSSProperties;
  /** Content over the photo, such as a caption. */
  children?: ReactNode;
}

interface Loaded {
  key: string;
  photo: HTMLImageElement;
  depth: ShaderPixels;
}

const FOLLOW: SpringConfig = { stiffness: 70, damping: 15, rest: 0.002 };
/** The longest side of the depth map as it is used: a smaller one is enlarged, so its edges are cleaned up at a fine scale. */
const DEPTH_SIDE = [768, 1024] as const;
const MIPMAPS = ["u_photo"];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const unit = (v: number, fallback: number) => (Number.isFinite(v) ? clamp(v, 0, 1) : fallback);

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  // Pictures on another domain need its permission (CORS) before a shader may read them.
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  return img;
}

function readDepth(img: HTMLImageElement): ShaderPixels {
  const side = Math.max(img.naturalWidth, img.naturalHeight);
  const k = clamp(side, ...DEPTH_SIDE) / side;
  const w = Math.max(1, Math.round(img.naturalWidth * k));
  const h = Math.max(1, Math.round(img.naturalHeight * k));
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2d");
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const grey = new Uint8Array(w * h);
  for (let i = 0; i < grey.length; i++) grey[i] = data[i * 4] ?? 0;
  const { near, own } = sharpenDepth(grey, w, h);
  for (let i = 0; i < near.length; i++) {
    data[i * 4] = near[i] ?? 0;
    data[i * 4 + 1] = own[i] ?? 0;
    data[i * 4 + 3] = 255;
  }
  return { data, width: w, height: h };
}

/**
 * DepthPhoto: the real <img> is always in the page. Once the photo and its depth map have loaded near the screen, a
 * shader draws the same picture over it at the same scale and slides it by depth. A spring follows the input and runs
 * only while it moves; a still photo draws nothing. Off screen the canvas is taken away and its GPU memory freed.
 */
export function DepthPhoto({
  src,
  depthSrc,
  alt,
  strength = 0.5,
  pivot = 0.5,
  input = "auto",
  view,
  hint = true,
  between,
  betweenDepth = 0.5,
  focalPoint = [0.5, 0.5],
  showDepth = false,
  loading = "lazy",
  className,
  style,
  children,
}: DepthPhotoProps) {
  const root = useRef<HTMLDivElement>(null);
  const middle = useRef<HTMLDivElement>(null);
  const back = useRef<ShaderCanvasHandle>(null);
  const front = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [status, setStatus] = useState<ShaderStatus>("idle");

  const amount = unit(strength, 0.5);
  const still = unit(pivot, 0.5);
  const cut = unit(betweenDepth, 0.5);
  const fx = unit(focalPoint[0], 0.5);
  const fy = unit(focalPoint[1], 0.5);
  const zoom = overscan(amount, still);
  const key = `${src}\n${depthSrc}`;
  const ready = near && loaded?.key === key ? loaded : null;
  // Without WebGL2 nothing moves, the content between included.
  const drawn = ready && status === "ready" ? ready : null;
  const vx = view && clamp(Number.isFinite(view[0]) ? view[0] : 0, -1, 1);
  const vy = view && clamp(Number.isFinite(view[1]) ? view[1] : 0, -1, 1);

  // Everything the frame loop reads, so moving never renders.
  const at = useRef({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, hand: [0, 0] as [number, number], scroll: 0, raf: 0, last: 0, hinted: false });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const props = useRef({ amount, still, cut, fx, fy, zoom, reduced, input, vx, vy, photo: drawn?.photo ?? null });
  const api = useRef({ wake: () => {}, paint: () => {} });

  useLayoutEffect(() => {
    props.current = { amount, still, cut, fx, fy, zoom, reduced, input, vx, vy, photo: drawn?.photo ?? null };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "240px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Both pictures load once the photo is close; a new src shows as a plain photo until its own map is ready.
  const have = loaded?.key === key;
  useEffect(() => {
    if (!near || have || !src || !depthSrc) return;
    let live = true;
    Promise.all([loadImage(src), loadImage(depthSrc)])
      .then(([photo, map]) => {
        if (!live || !photo.naturalWidth || !map.naturalWidth) return;
        setLoaded({ key, photo, depth: readDepth(map) });
      })
      .catch(() => {
        // The plain photo stays.
      });
    return () => {
      live = false;
    };
  }, [near, have, key, src, depthSrc]);

  useEffect(() => {
    const s = at.current;
    const paint = () => {
      const p = props.current;
      back.current?.render();
      front.current?.render();
      const el = root.current;
      const mid = middle.current;
      if (!mid || !el) return;
      if (!p.photo) {
        mid.style.transform = "";
        return;
      }
      const w = el.clientWidth;
      const h = el.clientHeight || 1;
      const [, , , shown] = coverRect(p.photo.naturalWidth / p.photo.naturalHeight, w / h, [p.fx, p.fy]);
      const px = -(h / shown / p.zoom) * p.amount * MAX_SHIFT * (p.cut - p.still);
      mid.style.transform = `translate3d(${(s.x.x * px).toFixed(2)}px, ${(s.y.x * px).toFixed(2)}px, 0)`;
    };
    const goal = (): [number, number] => {
      const p = props.current;
      if (p.vx !== undefined && p.vy !== undefined) return [p.vx, p.vy];
      if (p.reduced || p.input === "none") return [0, 0];
      return [clamp(s.hand[0], -1, 1), clamp(s.hand[1] + s.scroll, -1, 1)];
    };
    const tick = (now: number) => {
      const [gx, gy] = goal();
      const dt = Math.min(64, now - s.last);
      s.last = now;
      s.x = stepSpring(s.x, gx, dt, FOLLOW);
      s.y = stepSpring(s.y, gy, dt, FOLLOW);
      const done = isSettled(s.x, gx, FOLLOW) && isSettled(s.y, gy, FOLLOW);
      if (done) {
        s.x = { x: gx, v: 0 };
        s.y = { x: gy, v: 0 };
      }
      paint();
      s.raf = done ? 0 : requestAnimationFrame(tick);
    };
    api.current = {
      paint,
      wake: () => {
        // Nothing to move: not loaded, off screen or no WebGL2.
        if (!props.current.photo) return;
        if (props.current.reduced) {
          cancelAnimationFrame(s.raf);
          s.raf = 0;
          const [gx, gy] = goal();
          s.x = { x: gx, v: 0 };
          s.y = { x: gy, v: 0 };
          paint();
          return;
        }
        if (s.raf || document.visibilityState === "hidden") return;
        s.last = performance.now();
        s.raf = requestAnimationFrame(tick);
      },
    };
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  // Off screen or in a hidden tab the spring stops where it is and takes up again later.
  useEffect(() => {
    const s = at.current;
    if (drawn && visible) api.current.wake();
    else {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    }
  }, [drawn, visible, vx, vy, reduced, input]);
  useEffect(() => api.current.paint(), [amount, still, cut, fx, fy, drawn]);

  // The box can change size while nothing moves: the layer between has to follow the photo's new scale.
  useEffect(() => {
    const el = root.current;
    if (!el || !drawn || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => api.current.paint());
    ro.observe(el);
    const offPaper = onPaper(() => api.current.paint());
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [drawn]);

  // Scroll: how far the photo is from the middle of the screen, read only while it is near.
  useEffect(() => {
    const el = root.current;
    const s = at.current;
    if (!el || !drawn || reduced || input === "pointer" || input === "none") return;
    const touch = matchMedia("(hover: none)");
    const read = () => {
      if (input === "auto" && !touch.matches) s.scroll = 0;
      else {
        const r = el.getBoundingClientRect();
        s.scroll = clamp((r.top + r.height / 2 - innerHeight / 2) / ((innerHeight + r.height) / 2), -1, 1);
      }
      api.current.wake();
    };
    read();
    // Capture: a scroll inside a nested scroller moves the photo too.
    addEventListener("scroll", read, { passive: true, capture: true });
    addEventListener("resize", read);
    touch.addEventListener("change", read);
    return () => {
      s.scroll = 0;
      removeEventListener("scroll", read, { capture: true });
      removeEventListener("resize", read);
      touch.removeEventListener("change", read);
    };
  }, [drawn, reduced, input]);

  // The first time it is really on screen: a push on the spring, which swings out once and comes home.
  useEffect(() => {
    const el = root.current;
    const s = at.current;
    if (!el || !drawn || !hint || reduced || s.hinted || vx !== undefined || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || s.hinted) return;
        s.hinted = true;
        io.disconnect();
        if (s.x.v || s.x.x) return;
        s.x = { x: 0, v: -7 };
        s.y = { x: s.y.x, v: s.y.v - 1.5 };
        api.current.wake();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [drawn, hint, reduced, vx]);

  const points = input === "auto" || input === "pointer";
  const rest = () => {
    drag.current = null;
    at.current.hand = [0, 0];
    api.current.wake();
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (points && e.pointerType === "touch" && e.isPrimary) drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!points || !drawn) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (e.pointerType === "touch") {
      // A finger pulls the view from where it landed; up and down stays the page's.
      const d = drag.current;
      if (d?.id !== e.pointerId) return;
      at.current.hand = [((d.x - e.clientX) / r.width) * 2.4, ((d.y - e.clientY) / r.height) * 1.2];
    } else at.current.hand = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1];
    api.current.wake();
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && drag.current?.id === e.pointerId) rest();
  };

  const ratio = ready ? ready.photo.naturalWidth / ready.photo.naturalHeight : 1;
  const uniforms = useMemo(
    () =>
      ready && {
        u_photo: ready.photo,
        u_depth: ready.depth,
        u_depthSize: [ready.depth.width, ready.depth.height],
        u_ratio: ratio,
        u_focal: [fx, fy],
        u_shift: amount * MAX_SHIFT,
        u_pivot: still,
        u_zoom: zoom,
        u_cut: cut,
        u_view: showDepth ? 1 : 0,
        u_layer: 0,
      },
    [ready, ratio, fx, fy, amount, still, zoom, cut, showDepth],
  );
  const cutout = useMemo(() => uniforms && { ...uniforms, u_layer: 1 }, [uniforms]);
  const onFrame = (f: ShaderFrame) => f.setUniforms({ u_offset: [at.current.x.x, at.current.y.x] });

  return (
    <div
      ref={root}
      data-su-depth-photo=""
      data-state={drawn ? "depth" : "photo"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={(e) => (e.pointerType === "touch" ? undefined : rest())}
      className={cn("relative isolate aspect-[3/2] w-full overflow-hidden rounded-xl bg-muted", points && "touch-pan-y", className)}
      style={style}
    >
      <img
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        className="absolute inset-0 size-full object-cover select-none"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%`, transform: `scale(${(1 / zoom).toFixed(4)})` }}
      />
      {uniforms ? <ShaderCanvas ref={back} fragment={DEPTH_FRAGMENT} uniforms={uniforms} mipmaps={MIPMAPS} speed={0} minPixelRatio={2} onFrame={onFrame} onStatus={setStatus} className="pointer-events-none !absolute inset-0" /> : null}
      {between ? (
        <div ref={middle} className="absolute inset-0">
          {between}
        </div>
      ) : null}
      {between && cutout ? <ShaderCanvas ref={front} fragment={DEPTH_FRAGMENT} uniforms={cutout} mipmaps={MIPMAPS} speed={0} minPixelRatio={2} onFrame={onFrame} className="pointer-events-none !absolute inset-0" /> : null}
      {children}
    </div>
  );
}

export default DepthPhoto;
