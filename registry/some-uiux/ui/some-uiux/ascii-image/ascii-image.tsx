"use client";
/** @registry name="ascii-image" type="ui" title="ASCII Image" description="A photo drawn in text characters from the element's own monospace font: denser characters for darker tones (lighter ones on a dark page), dithered between neighbours so the tone holds, in the text colour or the photo's own colours. The real img keeps its alt text and size; the print develops from the top once in view." */

// Adapted from codse/animata (MIT, © Animata) animata/image/ascii-image.tsx @15d8ba4. Rewritten for a 2D canvas (no WebGL).

import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { fitCanvas, resolveRgba, watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { bayerMatrix, imageRect } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";

export const ASCII_CHARSETS = {
  ascii: " .:-=+*#%@",
  blocks: " ░▒▓█",
  braille: "⠀⠁⠃⠇⠏⠟⠿⡿⣿",
} as const;

export type AsciiCharset = keyof typeof ASCII_CHARSETS;

export interface AsciiImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "className" | "color" | "crossOrigin"> {
  /** The photo. Same-origin, or served with CORS headers; otherwise the plain photo shows. */
  src: string;
  /** Text alternative, kept on the real img. Pass "" for a decorative photo. */
  alt: string;
  /** A preset ("ascii", "blocks", "braille") or your own characters in any order: they are sorted by how much ink each covers. Default "ascii". */
  charset?: AsciiCharset | (string & {});
  /** Cell height in CSS px; the width is one character of the font. Default 12 (never below 4). */
  size?: number;
  /** "ink" draws every character in the text colour; "source" in its cell's colour from the photo. Default "ink". */
  color?: "ink" | "source";
  /** Tone contrast around mid-grey; 1 keeps the photo's tones. Default 1. */
  contrast?: number;
  /** Seconds for the print to develop from the top the first time it is in view; 0 shows it at once. Default 1.2. */
  intro?: number;
  /** On the root, which sizes the picture (e.g. "aspect-[4/5] w-80"). Its font, text colour and background style the print. */
  className?: string;
}

/** Entries in the tone lookup. */
const STEPS = 64;
const BAYER = bayerMatrix(4);

interface Atlas {
  canvas: HTMLCanvasElement;
  /** Cell size in device px. */
  cw: number;
  ch: number;
  /** For each tone step: the lighter and denser glyph either side of it, and how far between them it falls (0–1). */
  low: Uint8Array;
  high: Uint8Array;
  blend: Float32Array;
  /** Glyph index of the lightest glyph when it prints nothing (a space), else -1. */
  blank: number;
}

/**
 * Draws each glyph once, white, into one row of cells in the element's font, measures how much of its cell it inks,
 * sorts the glyphs by that, and builds a tone lookup: for each tone, the two glyphs either side of it and the blend
 * between them. The font is sized so a full block fills the cell's height, so solid areas stay solid.
 */
export function buildAtlas(characters: string, family: string, cellPx: number): Atlas | null {
  const glyphs = [...new Set(characters)].slice(0, 256);
  if (!glyphs.length) return null;
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return null;
  const ch = Math.max(4, Math.round(cellPx));
  probe.font = `100px ${family}`;
  const block = probe.measureText("█");
  const ascent = block.actualBoundingBoxAscent || block.fontBoundingBoxAscent || 96;
  const box = ascent + (block.actualBoundingBoxDescent || block.fontBoundingBoxDescent || 24);
  // A little larger than the cell, and clipped to it, so antialiased edges never leave a hairline between blocks.
  const fontSize = (ch / box) * 100 * 1.04;
  const font = `${fontSize}px ${family}`;
  probe.font = font;
  const cw = Math.max(2, Math.round(probe.measureText("M").width));
  const baseline = ascent * (fontSize / 100) - ch * 0.02;

  probe.canvas.width = cw;
  probe.canvas.height = ch;
  probe.font = font;
  probe.fillStyle = "#fff";
  const measured = glyphs.map((glyph) => {
    probe.clearRect(0, 0, cw, ch);
    probe.fillText(glyph, 0, baseline);
    const data = probe.getImageData(0, 0, cw, ch).data;
    let ink = 0;
    for (let i = 3; i < data.length; i += 4) ink += data[i] ?? 0;
    return { glyph, cover: ink / 255 / (cw * ch) };
  });
  measured.sort((a, b) => a.cover - b.cover);
  const densest = measured[measured.length - 1]?.cover || 1;
  const covers = measured.map((m) => m.cover / densest);

  const canvas = document.createElement("canvas");
  canvas.width = cw * measured.length;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.font = font;
  ctx.fillStyle = "#fff";
  measured.forEach(({ glyph }, i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * cw, 0, cw, ch);
    ctx.clip();
    ctx.fillText(glyph, i * cw, baseline);
    ctx.restore();
  });

  const low = new Uint8Array(STEPS);
  const high = new Uint8Array(STEPS);
  const blend = new Float32Array(STEPS);
  for (let s = 0; s < STEPS; s++) {
    const t = s / (STEPS - 1);
    let lo = 0;
    while (lo < covers.length - 1 && (covers[lo + 1] ?? 1) <= t) lo++;
    const hi = Math.min(lo + 1, covers.length - 1);
    const span = (covers[hi] ?? 0) - (covers[lo] ?? 0);
    low[s] = lo;
    high[s] = hi;
    blend[s] = span > 0 ? Math.min(1, Math.max(0, (t - (covers[lo] ?? 0)) / span)) : 0;
  }
  return { canvas, cw, ch, low, high, blend, blank: (covers[0] ?? 1) < 0.002 ? 0 : -1 };
}

/** The glyph for a cell: the tone's two neighbours, chosen by a 4×4 ordered dither so an area averages the exact tone. */
export function pickGlyph(atlas: Pick<Atlas, "low" | "high" | "blend">, cover: number, col: number, row: number): number {
  const s = Math.round(Math.min(1, Math.max(0, cover)) * (STEPS - 1));
  const threshold = BAYER[(row & 3) * 4 + (col & 3)] ?? 0.5;
  return (atlas.blend[s] ?? 0) > threshold ? (atlas.high[s] ?? 0) : (atlas.low[s] ?? 0);
}

/**
 * A photo printed in text characters. The real img stays in the page (it sets the size and carries the alt text);
 * the characters are drawn on a canvas over it, in the root's font, text colour and background, so Tailwind classes
 * restyle them. Denser characters print darker tones, or lighter tones on a dark page, so the photo never turns into
 * a negative. The first time it is in view the print develops from the top. Without canvas access to the photo (a
 * cross-origin image without CORS) the plain photo shows.
 */
export function AsciiImage({ src, alt, charset = "ascii", size = 12, color = "ink", contrast = 1, intro = 1.2, className, loading = "lazy", ...img }: AsciiImageProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion();
  // The print develops once per mount (remount it, e.g. with a key, to play it again), not on every setting change.
  const developed = useRef(false);
  // loading → ready (characters drawn), or plain (the photo can't be read: shown as it is).
  const [state, setState] = useState<"loading" | "ready" | "plain">("loading");
  const [cors, setCors] = useState(true);
  const picked = Object.hasOwn(ASCII_CHARSETS, charset) ? ASCII_CHARSETS[charset as AsciiCharset] : charset;
  const characters = picked || ASCII_CHARSETS.ascii;
  const cell = Math.max(4, size);
  const k = Math.max(0, contrast);

  // A new photo starts over; a photo that is already cached may be complete before React attaches onLoad.
  const [loaded, setLoaded] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setLoaded(false);
    setCors(true);
    setState("loading");
  }
  useEffect(() => {
    const el = image.current;
    if (!el) return;
    let current = true;
    el.decode().then(
      () => {
        if (!current || el.naturalWidth === 0) return;
        setLoaded(true);
        if (!cors) setState("plain");
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [src, cors]);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const photo = image.current;
    const ctx = cv?.getContext("2d");
    if (!loaded || !cors || !el || !cv || !photo || !ctx) return;
    const sample = document.createElement("canvas");
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;

    let atlas: Atlas | null = null;
    let cols = 0;
    let rows = 0;
    let tone = new Float32Array(0);
    let ink = "#000";
    let develop = intro > 0 && !reduced && !developed.current ? 0 : 1;
    let raf = 0;
    let cancelled = false;

    const read = (): boolean => {
      const { w, h, dpr } = fitCanvas(cv, el);
      const style = getComputedStyle(el);
      atlas = buildAtlas(characters, style.fontFamily || "monospace", cell * dpr);
      if (!atlas) return false;
      const [r, g, b] = resolveRgba(el, style.color || "currentColor");
      ink = `rgb(${r} ${g} ${b})`;
      // Light ink means a dark page: the densest characters go on the brightest parts.
      const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
      cols = Math.ceil(cv.width / atlas.cw);
      rows = Math.ceil(cv.height / atlas.ch);
      sample.width = cols;
      sample.height = rows;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "high";
      sctx.clearRect(0, 0, cols, rows);
      // Cover-fit like the img (object-cover), in cells: a cell spans cw × ch device px of the w × h box.
      const kx = cols / ((cols * atlas.cw) / dpr);
      const ky = rows / ((rows * atlas.ch) / dpr);
      const [dx, dy, dw, dh] = imageRect(photo.naturalWidth, photo.naturalHeight, w, h, "cover");
      sctx.drawImage(photo, dx * kx, dy * ky, dw * kx, dh * ky);
      let data: Uint8ClampedArray;
      try {
        data = sctx.getImageData(0, 0, cols, rows).data;
      } catch {
        return false;
      }
      tone = new Float32Array(cols * rows);
      for (let i = 0; i < tone.length; i++) {
        const lum = (0.2126 * (data[i * 4] ?? 0) + 0.7152 * (data[i * 4 + 1] ?? 0) + 0.0722 * (data[i * 4 + 2] ?? 0)) / 255;
        const c = Math.min(1, Math.max(0, (lum - 0.5) * k + 0.5));
        tone[i] = light ? c : 1 - c;
      }
      return true;
    };

    const paint = () => {
      const a = atlas;
      if (!a) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let y = 0; y < rows; y++) {
        // The print develops from the top: each row fades in as the front passes it.
        const t = y / Math.max(1, rows);
        const front = Math.min(1, Math.max(0, (develop * 1.35 - t) / 0.35));
        const grow = front * front * (3 - 2 * front);
        if (grow <= 0) break;
        for (let x = 0; x < cols; x++) {
          const glyph = pickGlyph(a, (tone[y * cols + x] ?? 0) * grow, x, y);
          if (glyph === a.blank) continue;
          ctx.drawImage(a.canvas, glyph * a.cw, 0, a.cw, a.ch, x * a.cw, y * a.ch, a.cw, a.ch);
        }
      }
      // Colour the white glyphs: the text colour, or each cell's colour from the photo.
      ctx.globalCompositeOperation = "source-in";
      if (color === "source") {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sample, 0, 0, cols, rows, 0, 0, cols * a.cw, rows * a.ch);
      } else {
        ctx.fillStyle = ink;
        ctx.fillRect(0, 0, cv.width, cv.height);
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const redraw = () => {
      if (cancelled) return;
      if (!read()) {
        setState("plain");
        return;
      }
      paint();
      setState("ready");
    };

    let introStart = 0;
    const step = (now: number) => {
      raf = 0;
      if (!introStart) introStart = now;
      developed.current = true;
      develop = Math.min(1, (now - introStart) / (intro * 1000));
      paint();
      if (develop < 1) raf = requestAnimationFrame(step);
    };

    redraw();
    const io = new IntersectionObserver(
      (entries) => {
        if (develop < 1 && !raf && entries.some((e) => e.isIntersecting && e.intersectionRatio > 0.25)) raf = requestAnimationFrame(step);
      },
      { threshold: [0, 0.25] },
    );
    if (develop < 1) io.observe(el);

    const ro = new ResizeObserver(redraw);
    ro.observe(el);
    window.addEventListener("resize", redraw);
    const unwatch = watchTheme(redraw);
    // A font class or style change on the root, and web fonts arriving, change the characters.
    const mo = new MutationObserver(redraw);
    mo.observe(el, { attributes: true, attributeFilter: ["class", "style"] });
    document.fonts?.ready.then(redraw);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      unwatch();
      window.removeEventListener("resize", redraw);
    };
  }, [loaded, cors, characters, cell, color, k, intro, reduced]);

  return (
    <div
      ref={root}
      data-su-ascii={state}
      className={cn("relative overflow-hidden bg-background font-mono text-foreground", state === "loading" && "motion-safe:animate-pulse", className)}
    >
      {/* A plain img: the component must work outside Next.js. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...img}
        ref={image}
        key={`${src}|${cors}`}
        src={src}
        alt={alt}
        loading={loading}
        crossOrigin={cors ? "anonymous" : undefined}
        onLoad={(e) => {
          setLoaded(true);
          // Loaded without CORS: it can't be read, so it shows as it is.
          if (!cors) setState("plain");
          img.onLoad?.(e);
        }}
        onError={(e) => {
          // Maybe a cross-origin image without CORS headers: load it again as a plain image.
          if (cors) setCors(false);
          else setState("plain");
          img.onError?.(e);
        }}
        className={cn("block size-full object-cover transition-opacity duration-300", state === "ready" ? "opacity-0" : state === "loading" ? "opacity-0" : "opacity-100")}
      />
      <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 transition-opacity duration-300", state === "ready" ? "opacity-100" : "opacity-0")} />
    </div>
  );
}

export default AsciiImage;
