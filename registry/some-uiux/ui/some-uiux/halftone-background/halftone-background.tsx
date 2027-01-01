"use client";
/** @registry name="halftone-background" type="block" title="Halftone Background" description="A picture printed as a rotated screen of dots, like a newspaper photo: a lit sphere by default, or any same-origin image. A loupe under the pointer prints finer; the print sweeps in when it first comes into view. Canvas, drawn once per size and theme." */

// Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/halftone-background.tsx @ade00ed.

import { useEffect, useRef } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { contentRects, fitCanvas, resolveRgba, watchContent, watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { densityScale, imageRect, intensityScale, tokenColor, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { onPaper } from "@/lib/some-uiux/utils";

export interface HalftoneBackgroundProps extends Omit<BackgroundProps, "speed"> {
  /**
   * An image to print as dots, same-origin or served with CORS headers (anything else falls back to the sphere).
   * Without one, a sphere lit from the upper left is printed.
   */
  src?: string;
  /** Distance between dots in px, before density. Default 9. */
  cell?: number;
  /** Screen angle in degrees; 45 is the classic print angle. Default 45. */
  angle?: number;
  /** A loupe under the pointer (or a held finger) that prints at a finer screen. Default true. */
  loupe?: boolean;
  /** Sweep the print in when it first comes into view. Default true; off with reduced motion. */
  intro?: boolean;
  /** Sphere centre as fractions of the box. Default [0.7, 0.48] on wide boxes, [0.5, 0.27] below 768px. */
  at?: [number, number];
  /** Sphere radius as a fraction of the box's shorter side. Default 0.34 (narrower on phones). */
  radius?: number;
  /** Keep the dots out from under your content (its text, buttons and media), with a soft edge. Default true. */
  clear?: boolean;
  /**
   * A text alternative for the print, when the picture is content (a portrait, a product) rather than decoration:
   * the box is then announced as an image with this label. Without it the print is hidden from assistive tech.
   */
  label?: string;
}

/** The loupe's radius in px (at most a fifth of the width), and how much finer its screen is. */
const LOUPE = 110;
const LOUPE_DETAIL = 2.2;
/** The loupe trails the pointer with this time constant, in seconds. */
const LOUPE_LAG = 0.08;
/** Paper texture: the faintest tone printed everywhere. */
const PAPER = 0.025;
const INTRO_MS = 900;
/** Soft edge of the clear zone round the content, in px. */
const CLEAR_FEATHER = 40;

/** How much ink (0 to 1) a point takes, in CSS px. */
export type HalftoneField = (x: number, y: number) => number;

/**
 * A sphere lit from the upper left with a soft shadow on the ground. With `light` ink (a dark page) the lit side
 * is printed instead of the shade, so the picture never reads as a negative.
 */
export function sphereField(width: number, height: number, light: boolean, at?: [number, number], radius?: number): HalftoneField {
  const wide = width >= 768;
  const r = radius != null ? Math.min(width, height) * Math.max(0.05, radius) : wide ? Math.min(width, height) * 0.34 : Math.min(width * 0.34, height * 0.2);
  const cx = width * (at?.[0] ?? (wide ? 0.7 : 0.5));
  const cy = height * (at?.[1] ?? (wide ? 0.48 : 0.27));
  const sun = { x: -0.55, y: -0.6, z: 0.58 };
  const shadow = { x: cx + r * 0.35, y: cy + r * 1.02, rx: r * 1.15, ry: r * 0.24 };
  return (x, y) => {
    const nx = (x - cx) / r;
    const ny = (y - cy) / r;
    const d2 = nx * nx + ny * ny;
    if (d2 < 1) {
      const nz = Math.sqrt(1 - d2);
      const lambert = Math.max(nx * sun.x + ny * sun.y + nz * sun.z, 0);
      const brightness = 0.12 + 0.88 * lambert;
      return Math.max(light ? brightness : 1 - brightness, PAPER);
    }
    if (light) return PAPER;
    const sx = (x - shadow.x) / shadow.rx;
    const sy = (y - shadow.y) / shadow.ry;
    const s = 1 - Math.sqrt(sx * sx + sy * sy);
    return s > 0 ? Math.max(PAPER, 0.55 * s * s) : PAPER;
  };
}

/**
 * `field` with the ink faded out over `boxes` ([x0, y0, x1, y1] in px): each box is a rounded rectangle, nearby
 * boxes melt into one shape (a smooth minimum of their distances), and the ink eases back in across CLEAR_FEATHER,
 * so the lines of a paragraph and its buttons clear one soft, organic area rather than a stack of rectangles.
 */
export function clearField(field: HalftoneField, boxes: [number, number, number, number][]): HalftoneField {
  if (!boxes.length) return field;
  const round = 14;
  const k = CLEAR_FEATHER;
  return (x, y) => {
    let d = Infinity;
    for (const [x0, y0, x1, y1] of boxes) {
      const hw = (x1 - x0) / 2;
      const hh = (y1 - y0) / 2;
      const r = Math.min(round, hw, hh);
      const qx = Math.abs(x - (x0 + hw)) - (hw - r);
      const qy = Math.abs(y - (y0 + hh)) - (hh - r);
      const s = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
      if (d === Infinity) d = s;
      else {
        const h = Math.max(k - Math.abs(d - s), 0) / k;
        d = Math.min(d, s) - h * h * k * 0.25;
      }
    }
    if (d <= 0) return 0;
    const t = Math.min(1, d / CLEAR_FEATHER);
    return field(x, y) * t * t * (3 - 2 * t);
  };
}

/** An image drawn to cover the box and sampled for its darkness (or its brightness for light ink). Null when it can't be read. */
function imageField(image: HTMLImageElement, width: number, height: number, light: boolean): HalftoneField | null {
  const scale = 0.5;
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  const [dx, dy, dw, dh] = imageRect(image.naturalWidth, image.naturalHeight, w, h, "cover");
  ctx.drawImage(image, dx, dy, dw, dh);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, w, h).data;
  } catch {
    // A cross-origin image without CORS can't be read.
    return null;
  }
  return (x, y) => {
    const i = Math.min(Math.max(Math.round(x * scale), 0), w - 1);
    const j = Math.min(Math.max(Math.round(y * scale), 0), h - 1);
    const k = (j * w + i) * 4;
    const lum = (0.2126 * (data[k] ?? 0) + 0.7152 * (data[k + 1] ?? 0) + 0.0722 * (data[k + 2] ?? 0)) / 255;
    return Math.max(light ? lum : 1 - lum, PAPER);
  };
}

/** Adds a rotated grid of dots sized by `field` to the current path. `grow` scales each dot (0 to 1) for the intro. */
export function screenDots(
  ctx: CanvasRenderingContext2D,
  field: HalftoneField,
  o: { width: number; height: number; cell: number; angle: number; ink?: number; grow?: (x: number, y: number) => number },
) {
  const { width, height, cell, angle, grow } = o;
  const ink = o.ink ?? 1;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const reach = Math.hypot(width, height) / 2 + cell;
  const n = Math.ceil(reach / cell);
  const ox = width / 2;
  const oy = height / 2;
  const max = cell * 0.5 * 1.18;
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const x = ox + (i * c - j * s) * cell;
      const y = oy + (i * s + j * c) * cell;
      if (x < -cell || y < -cell || x > width + cell || y > height + cell) continue;
      const r = max * Math.sqrt(Math.min(1, field(x, y) * ink)) * (grow ? grow(x, y) : 1);
      if (r > 0.25) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
  }
}

/**
 * A picture printed in halftone dots behind your content: a lit sphere, or any image. Canvas: the print is drawn
 * once per size, theme and image, then copied; only the loupe redraws, at a finer screen, while it moves. The print
 * sweeps in diagonally the first time it is mostly in view. Follows light and dark: light ink on a dark page prints
 * the light, not the shade. Reduced motion: no sweep, and the loupe jumps instead of gliding.
 */
export function HalftoneBackground({
  density,
  color,
  mask = "none",
  focus,
  intensity,
  paused,
  src,
  cell = 9,
  angle = 45,
  loupe = true,
  intro = true,
  at,
  radius,
  clear = true,
  label,
  className,
  style,
  children,
}: HalftoneBackgroundProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live, reduced } = useLive(root, paused);
  const css = tokenColor(color);
  const pitch = Math.max(4, cell / densityScale(density));
  const ink = intensityScale(intensity);
  const ax = at?.[0];
  const ay = at?.[1];
  // Read through refs so toggling pause or reduced motion doesn't rebuild the print.
  const still = useRef(false);
  // The sweep plays once per mount, not again when a prop changes.
  const swept = useRef(false);
  useEffect(() => {
    still.current = reduced || !!paused;
  }, [reduced, paused]);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const theta = (angle * Math.PI) / 180;
    const base = document.createElement("canvas");
    const bctx = base.getContext("2d");
    if (!bctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let field: HalftoneField | null = null;
    let image: HTMLImageElement | null = null;
    let fill = "rgb(128 128 128)";
    let light = false;
    let raf = 0;
    let last = 0;
    let visible = true;
    // 0: waiting to come into view; > 0: sweeping since then; -1: done (or no intro).
    let introStart = intro && !still.current && !swept.current ? 0 : -1;
    const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 0, target: 0, placed: false };

    const readInk = () => {
      const [r, g, b] = resolveRgba(el, css);
      fill = `rgb(${r} ${g} ${b})`;
      light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
    };

    const grow = (now: number): ((x: number, y: number) => number) | undefined => {
      if (introStart === 0) return () => 0;
      if (introStart < 0) return undefined;
      const t = (now - introStart) / INTRO_MS;
      return (x, y) => {
        const front = t * 1.5 - (x + y) / (w + h);
        const k = Math.min(Math.max(front * 3, 0), 1);
        return 1 - (1 - k) ** 3;
      };
    };

    const renderBase = (now = performance.now()) => {
      if (!field) return;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, w, h);
      bctx.fillStyle = fill;
      bctx.beginPath();
      screenDots(bctx, field, { width: w, height: h, cell: pitch, angle: theta, ink, grow: grow(now) });
      bctx.fill();
    };

    const loupeRadius = () => Math.min(LOUPE, w * 0.2);

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(base, 0, 0);
      if (!field || lens.r < 1) return;
      const f = field;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Under the loupe: clear the coarse print, then print finer.
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.r, 0, Math.PI * 2);
      ctx.clip();
      ctx.clearRect(lens.x - lens.r, lens.y - lens.r, lens.r * 2, lens.r * 2);
      ctx.fillStyle = fill;
      ctx.beginPath();
      const size = lens.r * 2 + pitch;
      const ox = lens.x - size / 2;
      const oy = lens.y - size / 2;
      ctx.translate(ox, oy);
      screenDots(ctx, (x, y) => f(x + ox, y + oy), { width: size, height: size, cell: pitch / LOUPE_DETAIL, angle: theta, ink });
      ctx.fill();
      ctx.restore();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, lens.r - 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = fill;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const build = () => {
      const fit = fitCanvas(cv, el);
      w = fit.w;
      h = fit.h;
      dpr = fit.dpr;
      base.width = fit.W;
      base.height = fit.H;
      const picture = (image?.complete && image.naturalWidth > 0 ? imageField(image, w, h, light) : null) ?? sphereField(w, h, light, ax != null && ay != null ? [ax, ay] : undefined, radius);
      field = clearField(picture, contentRects(el, clear, undefined, [12, 8]));
      renderBase();
      draw();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
      last = now;
      let busy = false;
      if (introStart > 0) {
        renderBase(now);
        if (now - introStart > INTRO_MS * 1.6) {
          introStart = -1;
          renderBase(now);
        } else busy = true;
      }
      if (still.current) {
        lens.x = lens.tx;
        lens.y = lens.ty;
        lens.r = lens.target;
      } else {
        const k = 1 - Math.exp(-dt / LOUPE_LAG);
        lens.x += (lens.tx - lens.x) * k;
        lens.y += (lens.ty - lens.y) * k;
        // The loupe opens and closes quickly, and never from nothing.
        lens.r += (lens.target - lens.r) * (1 - Math.exp(-dt / 0.06));
        if (lens.target === 0 && lens.r < loupeRadius() * 0.4) lens.r = 0;
        busy ||= Math.abs(lens.tx - lens.x) + Math.abs(lens.ty - lens.y) > 0.3 || Math.abs(lens.target - lens.r) > 0.3;
      }
      draw();
      if (busy) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    readInk();
    if (src) {
      image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => {
        build();
        start();
      };
      image.src = src;
    }
    build();

    const ro = new ResizeObserver(build);
    ro.observe(el);
    const offPaper = onPaper(build, () => cv);
    // A zoom change (CSS zoom on an ancestor) keeps the layout size, so no ResizeObserver call; the docs preview fires a window resize.
    window.addEventListener("resize", build);
    const unwatch = watchTheme(() => {
      readInk();
      build();
    });
    const unwatchContent = clear ? watchContent(el, build) : () => {};

    // Draw nothing while scrolled away or in a hidden tab; a tab coming back doesn't wake a print that is offscreen.
    let onScreen = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = !!entry?.isIntersecting;
        visible = onScreen && document.visibilityState === "visible";
        if (visible && introStart === 0 && (entry?.intersectionRatio ?? 0) > 0.3) {
          introStart = still.current ? -1 : performance.now();
          swept.current = true;
          if (introStart < 0) renderBase();
        }
        start();
      },
      { threshold: [0, 0.3] },
    );
    io.observe(el);
    const onVisibility = () => {
      visible = onScreen && document.visibilityState === "visible";
      start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const place = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      const k = rect.width ? w / rect.width : 1;
      lens.tx = (e.clientX - rect.left) * k;
      lens.ty = (e.clientY - rect.top) * k;
      if (!lens.placed) {
        lens.x = lens.tx;
        lens.y = lens.ty;
        lens.placed = true;
      }
      lens.target = loupeRadius();
      start();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || e.buttons) place(e);
    };
    const hide = () => {
      lens.target = 0;
      lens.placed = false;
      start();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") hide();
    };
    if (loupe) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerdown", place);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", hide);
      el.addEventListener("pointerleave", hide);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      offPaper();
      io.disconnect();
      unwatch();
      unwatchContent();
      window.removeEventListener("resize", build);
      document.removeEventListener("visibilitychange", onVisibility);
      if (image) image.onload = null;
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", place);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", hide);
      el.removeEventListener("pointerleave", hide);
    };
  }, [src, pitch, angle, loupe, intro, css, ink, ax, ay, radius, clear]);

  return (
    <BackgroundFrame
      ref={root}
      name="halftone-background"
      live={live}
      mask={mask}
      focus={focus}
      className={className}
      style={{ touchAction: loupe ? "pan-y" : undefined, ...style }}
      layer={<canvas ref={canvas} className="absolute inset-0" />}
    >
      {/* The canvas layer is always aria-hidden; a labelled print gets its own image role over it. */}
      {label ? <div role="img" aria-label={label} className="pointer-events-none absolute inset-0" /> : null}
      {children}
    </BackgroundFrame>
  );
}

export default HalftoneBackground;
