"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/**
 * Lens Carousel. A looping strip of pictures seen through a pane of thick glass whose two side edges are curved:
 * the picture in the middle is flat and sharp, the ones near either edge are pulled outward, swell taller, smear
 * sideways and split into colour fringes, the way a rounded glass edge bends what is behind it. Drag it, throw it,
 * press a side picture, the buttons or the arrow keys. Drawn by one WebGL2 fragment shader from a texture atlas, only
 * when something moves; without WebGL (or after a lost context) it falls back to a plain strip of images.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { SPRING, createSpring, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";

export interface LensSlide {
  src: string;
  /** What the picture shows, for screen readers. */
  alt: string;
  /** A short title under the strip while this slide is in front. */
  title?: string;
  /** A second line under the title (a place, a credit). */
  caption?: string;
}

export interface LensCarouselProps {
  /** The pictures, 1 to 16. The strip loops, so the last is followed by the first. */
  slides: LensSlide[];
  /** The slide in front, controlled. Any integer works; it wraps. */
  index?: number;
  /** The slide in front at first render, uncontrolled. Default 0. */
  defaultIndex?: number;
  /** Every change of the slide in front: drag, throw, buttons, keys, a press on a side slide or autoplay. */
  onIndexChange?: (index: number) => void;
  /** Smallest slide width in px. Slides grow with the strip so about three fit. Default 240. */
  slideWidth?: number;
  /** Slide height over width. Default 1.25. */
  aspect?: number;
  /** Space between slides in px. Default 16. */
  gap?: number;
  /** Corner radius of a slide in px. Default 18. */
  radius?: number;
  /** Width of each curved glass edge, as a share of the strip (0–0.45). 0 turns the glass off. Default 0.22. */
  rim?: number;
  /** How hard the edges pull the pictures outward (0–1). Default 0.55. */
  bend?: number;
  /** How much taller pictures swell at the very edge (0–1). Default 0.35. */
  swell?: number;
  /** Sideways smear at the very edge, in px (0–24). Default 10. */
  blur?: number;
  /** Colour fringe at the very edge, in px (0–16). Default 6. */
  fringe?: number;
  /** Advance on its own every `interval` ms. Adds a Pause button; stops on hover, focus, a drag, a hidden tab or off screen, and never runs with reduced motion. Default false. */
  autoplay?: boolean;
  interval?: number;
  /** Previous and Next buttons under the strip. Default true. */
  controls?: boolean;
  /** Title and caption of the front slide under the strip. Default true. */
  captions?: boolean;
  /** Name of the carousel. Default "Gallery". */
  label?: string;
  className?: string;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const MAX_SLIDES = 16;

/* ── WebGL ────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

// Everything below is in CSS pixels with y down. A slide is a rounded box; the glass maps each screen pixel near a
// side edge to a source position further out (pull) and nearer the middle line (swell), then smears and splits it.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uDpr, uPos, uN, uW, uH, uPitch, uRadius, uRim, uBend, uSwell, uBlur, uFringe, uCols, uRows;
uniform vec2 uCellInset;
uniform sampler2D uAtlas;
out vec4 outColor;

float sdRoundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

vec4 slideAt(vec2 p, float soft) {
  float q = (p.x - uSize.x * 0.5) / uPitch + uPos;
  float i = floor(q + 0.5);
  vec2 l = vec2((q - i) * uPitch, p.y - uSize.y * 0.5);
  float d = sdRoundBox(l, vec2(uW, uH) * 0.5, uRadius);
  float a = clamp(0.5 - d / soft, 0.0, 1.0);
  float idx = mod(i, uN);
  vec2 cell = vec2(mod(idx, uCols), floor(idx / uCols));
  vec2 uv = clamp(l / vec2(uW, uH) + 0.5, uCellInset, 1.0 - uCellInset);
  vec4 c = textureLod(uAtlas, (cell + uv) / vec2(uCols, uRows), 0.0);
  return vec4(c.rgb * a, a);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float edge = min(p.x, uSize.x - p.x);
  float side = p.x < uSize.x * 0.5 ? -1.0 : 1.0;
  float t = uRim > 0.0 ? clamp(edge / uRim, 0.0, 1.0) : 1.0;
  float e = (1.0 - t) * (1.0 - t);
  // Pull: inside the rim the source sits further out, so pictures near the edge are squeezed toward it. At the rim's
  // inner line position and slope both match the flat middle, so there is no seam.
  float src = uRim * (t - uBend * 1.6 * e);
  float sx = t < 1.0 ? (side < 0.0 ? src : uSize.x - src) : p.x;
  float sy = uSize.y * 0.5 + (p.y - uSize.y * 0.5) / (1.0 + uSwell * e * 1.2);
  float soft = 1.0 + e * (uBlur * 0.35 + 1.5);
  if (e < 0.0005) { outColor = slideAt(vec2(sx, sy), soft); return; }
  vec4 acc = vec4(0.0);
  float spread = uBlur * e;
  float shift = uFringe * e * side;
  for (int k = 0; k < 7; k++) {
    float o = (float(k) - 3.0) / 3.0 * spread;
    vec4 r = slideAt(vec2(sx + o + shift, sy), soft);
    vec4 g = slideAt(vec2(sx + o, sy), soft);
    vec4 b = slideAt(vec2(sx + o - shift, sy), soft);
    acc += vec4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0);
  }
  acc /= 7.0;
  // A faint highlight along the glass where it curves most.
  acc.rgb += vec3(0.06) * e * acc.a;
  outColor = acc;
}`;

interface GL {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  tex: WebGLTexture;
  buf: WebGLBuffer;
  u: Record<string, WebGLUniformLocation | null>;
  cols: number;
  rows: number;
  inset: [number, number];
  ready: boolean;
}

function initGL(canvas: HTMLCanvasElement): GL | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  const tex = gl.createTexture();
  const buf = gl.createBuffer();
  const linked = !!(vs && fs && prog) && (gl.attachShader(prog, vs), gl.attachShader(prog, fs), gl.linkProgram(prog), gl.getProgramParameter(prog, gl.LINK_STATUS) as boolean);
  // Linked programs keep their own copy, so the shaders can go now, whatever happened.
  for (const s of [vs, fs]) {
    if (!s) continue;
    if (prog && linked) gl.detachShader(prog, s);
    gl.deleteShader(s);
  }
  if (!linked || !prog || !tex || !buf) {
    gl.deleteProgram(prog);
    gl.deleteTexture(tex);
    gl.deleteBuffer(buf);
    return null;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const names = ["uSize", "uDpr", "uPos", "uN", "uW", "uH", "uPitch", "uRadius", "uRim", "uBend", "uSwell", "uBlur", "uFringe", "uCols", "uRows", "uCellInset", "uAtlas"];
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.clearColor(0, 0, 0, 0);
  return { gl, prog, tex, buf, u, cols: 1, rows: 1, inset: [0, 0], ready: false };
}

/** Frees what initGL made. Objects of a lost context are already gone, so there is nothing to free then. */
function disposeGL(ctx: GL) {
  ctx.ready = false;
  const { gl } = ctx;
  if (gl.isContextLost()) return;
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.useProgram(null);
  gl.deleteTexture(ctx.tex);
  gl.deleteBuffer(ctx.buf);
  gl.deleteProgram(ctx.prog);
}

/** Draws every slide, cover-cropped, into one atlas canvas: one texture however many slides there are. */
async function buildAtlas(slides: LensSlide[], aspect: number, maxSize: number) {
  const n = slides.length;
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const cw = Math.floor(Math.min(480, maxSize / cols, maxSize / rows / aspect));
  const ch = Math.floor(cw * aspect);
  const canvas = document.createElement("canvas");
  canvas.width = cw * cols;
  canvas.height = ch * rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const images = await Promise.all(
    slides.map((s) => {
      const img = new Image();
      img.src = s.src;
      return img.decode().then(
        () => img,
        () => null,
      );
    }),
  );
  images.forEach((img, i) => {
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    ctx.fillStyle = "#8884";
    ctx.fillRect(x, y, cw, ch);
    if (!img) return;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    // Clip to the cell: a cover crop overflows it, and must not paint over the neighbours.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cw, ch);
    ctx.clip();
    ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h);
    ctx.restore();
  });
  return { canvas, cols, rows, inset: [1 / cw, 1 / ch] as [number, number] };
}

/* ── Component ───────────────────────────────────────────────────────────────────────────────────────────────────── */

const ChevronIcon = ({ dir }: { dir: -1 | 1 }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);

const roundButton = cn(
  "grid size-9 flex-none cursor-pointer place-items-center rounded-full border bg-card text-foreground shadow-xs transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out)",
  "hover:bg-muted active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 pointer-coarse:size-11",
  focusRing,
);

export function LensCarousel({
  slides: allSlides,
  index,
  defaultIndex = 0,
  onIndexChange,
  slideWidth = 240,
  aspect: aspectProp = 1.25,
  gap = 16,
  radius = 18,
  rim: rimProp = 0.22,
  bend = 0.55,
  swell = 0.35,
  blur = 10,
  fringe = 6,
  autoplay = false,
  interval = 4000,
  controls = true,
  captions = true,
  label = "Gallery",
  className,
}: LensCarouselProps) {
  const slides = allSlides.slice(0, MAX_SLIDES);
  const n = Math.max(1, slides.length);
  const aspect = clamp(aspectProp, 0.6, 1.8);
  const rim = clamp(rimProp, 0, 0.45);
  const [inner, setInner] = useState(defaultIndex);
  const current = mod(index ?? inner, n);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const glRef = useRef<GL | null>(null);
  const [mode, setMode] = useState<"strip" | "glass">("strip");
  const [width, setWidth] = useState(0);
  // The strip position in slides (unbounded; the slide in front is its rounding, wrapped). Read by every draw.
  const pos = useRef(index ?? defaultIndex);
  const spring = useRef<SpringHandle | null>(null);
  const [said, setSaid] = useState("");
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(true);
  const regionId = useId();

  const w = Math.max(slideWidth, Math.min(420, width * 0.34));
  const h = w * aspect;
  const pitch = w + gap;
  const height = Math.round(h * (1 + swell * 0.5) + 12);
  const geometry = useRef({ w, h, pitch, height, width, rim, bend, swell, blur, fringe, radius, n });
  useLayoutEffect(() => {
    geometry.current = { w, h, pitch, height, width, rim, bend, swell, blur, fringe, radius, n };
  });

  const draw = useCallback(() => {
    const g = geometry.current;
    const ctx = glRef.current;
    const c = canvas.current;
    if (ctx?.ready && c) {
      const { gl, u } = ctx;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const bw = Math.round(g.width * dpr);
      const bh = Math.round(g.height * dpr);
      if (c.width !== bw || c.height !== bh) {
        c.width = bw;
        c.height = bh;
      }
      gl.viewport(0, 0, bw, bh);
      gl.uniform2f(u.uSize ?? null, g.width, g.height);
      gl.uniform1f(u.uDpr ?? null, dpr);
      gl.uniform1f(u.uPos ?? null, pos.current);
      gl.uniform1f(u.uN ?? null, g.n);
      gl.uniform1f(u.uW ?? null, g.w);
      gl.uniform1f(u.uH ?? null, g.h);
      gl.uniform1f(u.uPitch ?? null, g.pitch);
      gl.uniform1f(u.uRadius ?? null, Math.min(g.radius, g.w / 2));
      gl.uniform1f(u.uRim ?? null, g.rim * g.width);
      gl.uniform1f(u.uBend ?? null, clamp(g.bend, 0, 1));
      gl.uniform1f(u.uSwell ?? null, clamp(g.swell, 0, 1));
      gl.uniform1f(u.uBlur ?? null, clamp(g.blur, 0, 24));
      gl.uniform1f(u.uFringe ?? null, clamp(g.fringe, 0, 16));
      gl.uniform1f(u.uCols ?? null, ctx.cols);
      gl.uniform1f(u.uRows ?? null, ctx.rows);
      gl.uniform2f(u.uCellInset ?? null, ctx.inset[0], ctx.inset[1]);
      gl.uniform1i(u.uAtlas ?? null, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    // The plain strip: each slide at its nearest place in the loop.
    const el = strip.current;
    if (!el) return;
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement;
      const k = mod(i - pos.current + g.n / 2, g.n) - g.n / 2;
      child.style.transform = `translate3d(${k * g.pitch - g.w / 2}px, 0, 0)`;
    }
  }, []);

  // Size: follow the stage's width.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    const offPaper = onPaper(
      () => {
        flushSync(() => setWidth(el.clientWidth));
        draw();
      },
      () => (glRef.current?.ready ? canvas.current : null),
    );
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [draw]);

  useLayoutEffect(() => draw());

  // WebGL: set up, build the atlas, recover from a lost context.
  const atlasKey = slides.map((s) => s.src).join("|") + `@${aspect}`;
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let cancelled = false;
    const start = async () => {
      const ctx = slides.length ? initGL(c) : null;
      glRef.current = ctx;
      if (!ctx) return setMode("strip");
      const atlas = await buildAtlas(slides, aspect, Math.min(4096, ctx.gl.getParameter(ctx.gl.MAX_TEXTURE_SIZE) as number));
      if (cancelled || !atlas || ctx.gl.isContextLost()) return;
      const { gl } = ctx;
      gl.bindTexture(gl.TEXTURE_2D, ctx.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
      ctx.cols = atlas.cols;
      ctx.rows = atlas.rows;
      ctx.inset = atlas.inset;
      ctx.ready = true;
      draw();
      setMode("glass");
    };
    const lost = (e: Event) => {
      // preventDefault lets the browser restore the context later. Its objects died with it: drop them.
      e.preventDefault();
      if (glRef.current) glRef.current.ready = false;
      glRef.current = null;
      setMode("strip");
    };
    const restored = () => void start();
    c.addEventListener("webglcontextlost", lost);
    c.addEventListener("webglcontextrestored", restored);
    void start();
    return () => {
      cancelled = true;
      c.removeEventListener("webglcontextlost", lost);
      c.removeEventListener("webglcontextrestored", restored);
      // New pictures build new objects on the same context, so free this set either way.
      const ctx = glRef.current;
      glRef.current = null;
      if (!ctx) return;
      disposeGL(ctx);
      // When the canvas itself is gone (unmount, not a new slide list or a StrictMode re-run, which keep it in the
      // page), give the context back at once instead of waiting for garbage collection: browsers cap live contexts.
      window.setTimeout(() => {
        if (!c.isConnected && !ctx.gl.isContextLost()) ctx.gl.getExtension("WEBGL_lose_context")?.loseContext();
      });
    };
  }, [atlasKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Motion: one spring on the position; draws only while it moves.
  useEffect(() => {
    spring.current = createSpring(pos.current, {
      config: SPRING.glide,
      onUpdate: (v) => {
        pos.current = v;
        draw();
      },
    });
    return () => spring.current?.stop();
  }, [draw]);

  const commit = (next: number, by: "user" | "auto") => {
    const wrapped = mod(next, n);
    if (index === undefined) setInner(wrapped);
    if (wrapped !== current) onIndexChange?.(wrapped);
    // Only what the reader did is announced; the slideshow's own steps are not.
    if (by === "user") {
      const s = slides[wrapped];
      setSaid(`${s?.title ?? s?.alt ?? "Slide"}, ${wrapped + 1} of ${n}`);
    }
  };

  /** Glide to strip position `target` (an integer; it wraps), keeping the spring's speed. */
  const goTo = (target: number, by: "user" | "auto" = "user") => {
    const s = spring.current;
    if (!s) return;
    s.set(target);
    commit(Math.round(target), by);
  };
  const goToRef = useRef(goTo);
  useLayoutEffect(() => {
    goToRef.current = goTo;
  });

  // A controlled index that changes from outside glides there by the shortest way round.
  useEffect(() => {
    if (index === undefined) return;
    const s = spring.current;
    if (!s) return;
    const at = Math.round(s.target);
    if (mod(at, n) === mod(index, n)) return;
    const delta = mod(index - at + n / 2, n) - n / 2;
    s.set(at + Math.round(delta));
  }, [index, n]);

  const step = (dir: number) => goTo(Math.round(spring.current?.target ?? pos.current) + dir);

  /* Drag and throw. */
  const drag = useRef<{ id: number; x: number; from: number; samples: { x: number; t: number }[]; moved: boolean } | null>(null);
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    spring.current?.stop();
    drag.current = { id: e.pointerId, x: e.clientX, from: pos.current, samples: [{ x: e.clientX, t: e.timeStamp }], moved: false };
    setHeld(true);
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    pos.current = d.from - dx / pitch;
    spring.current?.jump(pos.current);
  };
  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setHeld(false);
    if (!d.moved) {
      // A press on a side slide brings it to the front.
      const rect = e.currentTarget.getBoundingClientRect();
      const k = Math.round((e.clientX - rect.left - rect.width / 2) / pitch);
      if (k !== 0) goTo(Math.round(pos.current) + k);
      else spring.current?.set(Math.round(pos.current));
      return;
    }
    // A throw carries on: project the hand's speed about 220ms ahead, land on the nearest slide, at most three away.
    const v = releaseVelocity(d.samples, e.timeStamp); // px per ms; a strip dragged left shows the next slide
    const projected = pos.current - (v * 220) / pitch;
    const here = Math.round(pos.current);
    const target = clamp(Math.round(projected), here - 3, here + 3);
    spring.current?.set(target, { velocity: (-v * 1000) / pitch });
    commit(target, "user");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = Math.round(spring.current?.target ?? pos.current);
    if (e.key === "ArrowRight") goTo(at + 1);
    else if (e.key === "ArrowLeft") goTo(at - 1);
    else if (e.key === "Home") goTo(at - mod(at, n));
    else if (e.key === "End") goTo(at - mod(at, n) + n - 1);
    else return;
    e.preventDefault();
  };

  // Autoplay: holds while the pointer is over the pictures, focus is in the carousel (except on the Play/Pause button,
  // so pressing Play there starts it at once), a drag, a hidden tab, off screen, Pause and reduced motion.
  const [hover, setHover] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setVisible(entries.some((x) => x.isIntersecting)));
    io.observe(el);
    const vis = () => setTabHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const playing = autoplay && !paused && !reduced && n > 1;
  const running = playing && !hover && !focusWithin && !held && !tabHidden && visible;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => goToRef.current(Math.round(spring.current?.target ?? pos.current) + 1, "auto"), clamp(interval, 1000, 10000));
    return () => window.clearTimeout(t);
  }, [running, current, interval]);

  const front = slides[current];

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("grid w-full gap-3", className)}
      onFocusCapture={(e) => setFocusWithin(!(e.target as HTMLElement).closest("[data-su-lens-play]"))}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
      }}
    >
      <div
        ref={stage}
        role="group"
        aria-roledescription="slide"
        aria-label={front ? `${current + 1} of ${n}: ${front.alt}` : undefined}
        aria-describedby={regionId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        className={cn("relative w-full touch-pan-y overflow-hidden rounded-2xl outline-none select-none", held ? "cursor-grabbing" : "cursor-grab", focusRing)}
        style={{ height }}
      >
        <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 size-full", mode === "glass" ? "opacity-100" : "opacity-0")} />
        <div ref={strip} aria-hidden="true" className={cn("absolute top-1/2 left-1/2", mode === "glass" && "invisible")} style={{ height: h, marginTop: -h / 2 }}>
          {slides.map((s, i) => (
            <img
              key={i}
              src={s.src}
              alt=""
              draggable={false}
              className="absolute top-0 left-0 max-w-none object-cover"
              style={{ width: w, height: h, borderRadius: radius, transform: `translate3d(${(mod(i - (index ?? defaultIndex) + n / 2, n) - n / 2) * pitch - w / 2}px,0,0)` }}
            />
          ))}
        </div>
        <span id={regionId} className="sr-only">
          Drag, or use the left and right arrow keys, to see the other pictures.
        </span>
      </div>
      {(captions || controls || autoplay) && (
        <div className="flex min-h-9 items-center gap-3 px-1">
          {captions && front && (
            <div className="min-w-0 flex-1">
              <p key={current} className="truncate text-[14px] font-medium motion-safe:animate-[su-lens-caption-in_220ms_var(--su-ease-out)_both]">
                {front.title ?? front.alt}
              </p>
              <p className="truncate text-[12.5px] text-muted-foreground tabular-nums">
                {front.caption ? `${front.caption} · ` : ""}
                {current + 1} / {n}
              </p>
            </div>
          )}
          <div className="ml-auto flex flex-none items-center gap-2">
            {autoplay && !reduced && (
              <button type="button" data-su-lens-play="" onClick={() => setPaused((p) => !p)} className={roundButton} aria-label={paused ? "Play the slideshow" : "Pause the slideshow"}>
                <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
                  {paused ? <path d="M5 3.5v9l7.5-4.5z" /> : <path d="M4.5 3.5h2.5v9H4.5zM9 3.5h2.5v9H9z" />}
                </svg>
              </button>
            )}
            {controls && n > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} className={roundButton} aria-label="Previous picture">
                  <ChevronIcon dir={-1} />
                </button>
                <button type="button" onClick={() => step(1)} className={roundButton} aria-label="Next picture">
                  <ChevronIcon dir={1} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </span>
    </section>
  );
}

export default LensCarousel;
