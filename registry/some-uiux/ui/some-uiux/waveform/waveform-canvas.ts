"use client";
/** @registry part-of="waveform" */
/* Canvas plumbing for the waveforms: a DPR-aware size that follows the element, theme colours resolved to sRGB, and a bar
   painter that snaps every edge to a device pixel so bars stay crisp on any screen. */

import { useEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { onPaper } from "@/lib/some-uiux/utils";
import { clamp01 } from "./waveform-utils";

export interface CanvasBox {
  /** Layout size in CSS px. */
  w: number;
  h: number;
  /** Device px per CSS px: devicePixelRatio (max 3) times any CSS zoom or scale on the way up. */
  dpr: number;
  /** Bumps when the theme (light, dark, a custom palette) may have changed, so colours are read again. */
  theme: number;
}

/** How much `el` is drawn bigger or smaller than its layout size (CSS zoom, a scale transform on an ancestor). */
function drawScale(el: HTMLElement): number {
  const w = el.offsetWidth;
  const s = w ? el.getBoundingClientRect().width / w : 1;
  return s > 0 && Number.isFinite(s) ? s : 1;
}

/** The size of `ref`'s element, its pixel density and a theme counter. Null until measured (the first paint is empty). */
export function useCanvasBox(ref: RefObject<HTMLElement | null>): CanvasBox | null {
  const [box, setBox] = useState<CanvasBox | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let theme = 0;
    const measure = () => {
      // Layout size with its fractions (clientWidth rounds), so the backing store matches the box to the device pixel.
      const scale = drawScale(el);
      const r = el.getBoundingClientRect();
      const w = r.width / scale;
      const h = r.height / scale;
      const dpr = Math.min(3, window.devicePixelRatio || 1) * scale;
      setBox((b) => (b && Math.abs(b.w - w) < 0.01 && Math.abs(b.h - h) < 0.01 && Math.abs(b.dpr - dpr) < 0.01 && b.theme === theme ? b : { w, h, dpr, theme }));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    const offPaper = onPaper(
      () => flushSync(measure),
      () => el.querySelectorAll("canvas"),
    );
    // A window moved to another screen, or browser zoom: the density changes without a resize.
    let mq: MediaQueryList | null = null;
    const watchDpr = () => {
      mq?.removeEventListener("change", onDpr);
      if (typeof matchMedia !== "function") return;
      mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      mq.addEventListener("change", onDpr);
    };
    const onDpr = () => {
      watchDpr();
      measure();
    };
    watchDpr();
    const onTheme = () => {
      theme++;
      measure();
    };
    const mo = typeof MutationObserver === "function" ? new MutationObserver(onTheme) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
    scheme?.addEventListener("change", onTheme);
    return () => {
      ro?.disconnect();
      offPaper();
      mo?.disconnect();
      mq?.removeEventListener("change", onDpr);
      scheme?.removeEventListener("change", onTheme);
    };
  }, [ref]);
  return box;
}

/** Sizes the canvas backing store to `box` and returns a context that draws in CSS px. Null without a 2D context. */
export function prepareCanvas(canvas: HTMLCanvasElement, box: CanvasBox): CanvasRenderingContext2D | null {
  const W = Math.max(1, Math.round(box.w * box.dpr));
  const H = Math.max(1, Math.round(box.h * box.dpr));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(W / Math.max(1, box.w), 0, 0, H / Math.max(1, box.h), 0, 0);
  ctx.clearRect(0, 0, box.w, box.h);
  return ctx;
}

let probeCtx: CanvasRenderingContext2D | null | undefined;

/**
 * Any CSS colour (a token like `var(--primary)`, `currentColor`, color-mix, oklch) resolved in `el`'s context to an
 * `rgba()` string the canvas understands everywhere. Falls back to `fallback` when it cannot be read.
 */
export function resolveColor(el: HTMLElement, css: string, fallback = "rgba(128,128,128,1)"): string {
  try {
    const probe = document.createElement("span");
    probe.style.color = css;
    probe.style.display = "none";
    el.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    if (probeCtx === undefined) {
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      probeCtx = c.getContext("2d", { willReadFrequently: true });
    }
    if (!probeCtx || !computed) return fallback;
    probeCtx.clearRect(0, 0, 1, 1);
    probeCtx.fillStyle = "rgba(0,0,0,0)";
    probeCtx.fillStyle = computed;
    probeCtx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = probeCtx.getImageData(0, 0, 1, 1).data;
    return `rgba(${r},${g},${b},${Math.round((a / 255) * 1000) / 1000})`;
  } catch {
    return fallback;
  }
}

export interface BarLayout {
  /** Left edge of the first bar, CSS px. */
  x0: number;
  step: number;
  count: number;
}

/** Bars of `barWidth` and `barGap` that fit `width`, centred so the spare pixels are shared between both ends. */
export function layoutBars(width: number, barWidth: number, barGap: number): BarLayout {
  const step = Math.max(1, barWidth + barGap);
  const count = Math.max(0, Math.floor((width + barGap) / step));
  const used = count ? count * step - barGap : 0;
  return { x0: Math.floor((width - used) / 2), step, count };
}

export interface PaintBars {
  levels: readonly number[];
  layout: BarLayout;
  /** Drawing height in CSS px, and the inset top and bottom. */
  height: number;
  barWidth: number;
  radius: number;
  /** Shortest bar, CSS px: silence still reads as a row of dots. */
  minHeight: number;
  align: "center" | "bottom";
  dpr: number;
  /** Draw bar `i` at `layout.x0 + offsetX + i * step` (a scrolling waveform moves the whole row). */
  offsetX?: number;
  /** Per-bar opacity, 0..1 (multiplies the fill colour's own alpha). */
  alpha?: (level: number, index: number) => number;
}

const snap = (v: number, dpr: number) => Math.round(v * dpr) / dpr;

/** Paints the bars with the current fillStyle. Every edge lands on a device pixel. */
export function paintBars(ctx: CanvasRenderingContext2D, p: PaintBars) {
  const { levels, layout, height, barWidth, radius, minHeight, align, dpr, offsetX = 0, alpha } = p;
  const w = snap(barWidth, dpr);
  const base = ctx.globalAlpha;
  for (let i = 0; i < levels.length; i++) {
    const v = clamp01(levels[i] ?? 0);
    const x = snap(layout.x0 + offsetX + i * layout.step, dpr);
    const h = snap(Math.max(minHeight, v * height), dpr);
    const y = align === "bottom" ? snap(height - h, dpr) : snap((height - h) / 2, dpr);
    ctx.globalAlpha = base * (alpha ? clamp01(alpha(v, i)) : 1);
    const r = Math.min(radius, w / 2, h / 2);
    if (r > 0 && typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
  }
  ctx.globalAlpha = base;
}

/** Fades both ends of what is drawn to transparent over `px` CSS px. */
export function fadeEnds(ctx: CanvasRenderingContext2D, width: number, height: number, px: number) {
  if (px <= 0 || width <= 0) return;
  const f = Math.min(0.35, px / width);
  const g = ctx.createLinearGradient(0, 0, width, 0);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(f, "rgba(0,0,0,0)");
  g.addColorStop(1 - f, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,1)");
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
