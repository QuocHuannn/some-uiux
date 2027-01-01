"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/terminal-disintegrate/{terminal-disintegrate,terminal-particles,terminal-grid,terminal-random}.ts(x) @bbef4bc. */

/**
 * TerminalDisintegrate: text-mode screens drawn from box-drawing glyphs that burn into drifting embers and settle back
 * as the next screen. It is a scrubber: drag across it (or use the arrow keys) and the debris flies forwards or
 * backwards through the same paths, so a screen can be pulled apart and put back together at any speed. On its own it
 * sweeps through every screen and back, until someone takes over.
 *
 * Changes from the source: any number of screens given as plain text lines (the source drew three fixed phone screens),
 * glyph weight read from the characters, theme colours from CSS (`color` and the background you give it), a Play /
 * Pause button, auto-play that stops for good on interaction instead of resuming, the current screen's text available
 * to screen readers, a frame loop that runs only while something moves and never off screen or in a hidden tab, and
 * reduced motion (no embers or entrance: screens cross-fade under the scrub; auto-play starts paused).
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";

export interface TerminalScreen {
  /** Short name, read out with the position ("2 of 3, Latency"). */
  label: string;
  /** The screen as monospaced text, one string per row. Box-drawing and shade glyphs are drawn lighter than letters. */
  lines: string[];
}

export interface TerminalDisintegrateProps {
  screens: TerminalScreen[];
  /** Sweep through every screen and back on its own until someone drags, presses a key or presses Pause. */
  autoPlay?: boolean;
  /** Milliseconds one sweep from the first screen to the last takes. */
  sweep?: number;
  /** Milliseconds the sweep rests at each end. */
  hold?: number;
  /** Pixels of curling sway on drifting embers. */
  turbulence?: number;
  /** Share of embers (0–1) that flicker into spark glyphs mid-flight. */
  scorch?: number;
  /** Show the screen counter, the progress rail and the hint. The Play button stays while auto-play is on. */
  chrome?: boolean;
  /** Accessible name of the scrubber. */
  label?: string;
  hint?: string;
  /** On the frame: size and colours (text colour is the glyph colour). Default: card colours, 440px tall. */
  className?: string;
  style?: CSSProperties;
}

/* ── Glyphs and particles (pure) ── */

interface Cell {
  ch: string;
  a: number;
}
type Grid = Cell[][];

interface Particle {
  ch: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  a0: number;
  a1: number;
  begin: number;
  end: number;
  seed: number;
}

const BOX = /[─│┌┐└┘├┤┬┴┼╭╮╰╯═║╔╗╚╝╠╣╦╩╬╴╵╶╷┄┆]/;
const LIGHT = /[░▒·.:'`,_\-]/;
/** How strongly a glyph is inked: frames and fills lighter than words and solid blocks. */
const weightOf = (ch: string) => (BOX.test(ch) ? 0.5 : LIGHT.test(ch) ? 0.55 : 0.95);

function toGrid(lines: string[], cols: number, rows: number): Grid {
  return Array.from({ length: rows }, (_, r) => {
    const chars = Array.from(lines[r] ?? "");
    return Array.from({ length: cols }, (_, c) => {
      const ch = chars[c] ?? " ";
      return { ch, a: ch === " " ? 0 : weightOf(ch) };
    });
  });
}

/** mulberry32: the same seed gives the same sequence in [0, 1). */
function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Two sines per axis: a cheap, smooth sway unique to each ember. */
const curl = (seed: number, t: number, axis: number) => {
  const base = seed * 0.0173 + axis * 7.91;
  return Math.sin(base + t * 5.21) * 0.6 + Math.sin(base * 1.6 + t * 11.4) * 0.4;
};
const SPARKS = [".", ":", "·", "*", "+", "◦", "▪", "▫", "°"];

interface Place {
  x: number;
  y: number;
  cw: number;
  ch: number;
  w: number;
  h: number;
}

function eachLit(g: Grid, visit: (cell: Cell, r: number, c: number, cols: number) => void) {
  g.forEach((row, r) => row.forEach((cell, c) => cell.a > 0.04 && visit(cell, r, c, row.length)));
}

/** Embers leaving a screen: they peel off column by column with the wind and drift towards the middle. */
function outgoing(g: Grid, at: Place, wind: number, seed: number): Particle[] {
  const rng = seeded(seed);
  const cx = at.w / 2 + wind * 60;
  const cy = at.h / 2;
  const out: Particle[] = [];
  eachLit(g, (cell, r, c, cols) => {
    const spreadX = 60 + rng() * 110;
    const spreadY = (rng() - 0.5) * 180;
    const col = c / Math.max(1, cols - 1);
    const begin = (wind > 0 ? 1 - col : col) * 0.55 + rng() * 0.04;
    out.push({ ch: cell.ch, x0: at.x + c * at.cw, y0: at.y + r * at.ch, x1: cx + wind * spreadX * (rng() < 0.5 ? -0.4 : 1), y1: cy + spreadY, a0: cell.a, a1: 0, begin, end: Math.min(0.72, begin + 0.28 + rng() * 0.1), seed: Math.floor(rng() * 1e7) });
  });
  return out;
}

/** Embers arriving: they gather from the middle into the next screen, column by column. */
function incoming(g: Grid, at: Place, wind: number, seed: number): Particle[] {
  const rng = seeded(seed);
  const cx = at.w / 2 - wind * 60;
  const cy = at.h / 2;
  const out: Particle[] = [];
  eachLit(g, (cell, r, c, cols) => {
    const spreadX = 60 + rng() * 110;
    const spreadY = (rng() - 0.5) * 180;
    const col = c / Math.max(1, cols - 1);
    const begin = 0.35 + (wind > 0 ? col : 1 - col) * 0.5 + rng() * 0.04;
    out.push({ ch: cell.ch, x0: cx - wind * spreadX * (rng() < 0.5 ? -0.4 : 1), y0: cy + spreadY, x1: at.x + c * at.cw, y1: at.y + r * at.ch, a0: 0, a1: cell.a, begin, end: Math.min(0.96, begin + 0.28 + rng() * 0.1), seed: Math.floor(rng() * 1e7) });
  });
  return out;
}

/** The opening: embers fly in from all round and the centre of the first screen fills first. */
function entrance(g: Grid, at: Place, seed: number): Particle[] {
  const rng = seeded(seed);
  const rows = g.length;
  const cols = g[0]?.length ?? 0;
  const mx = at.x + (cols * at.cw) / 2;
  const my = at.y + (rows * at.ch) / 2;
  const maxR = Math.hypot(cols * at.cw, rows * at.ch) / 2 || 1;
  const out: Particle[] = [];
  eachLit(g, (cell, r, c) => {
    const x1 = at.x + c * at.cw;
    const y1 = at.y + r * at.ch;
    const angle = rng() * Math.PI * 2;
    const dist = Math.min(at.w, at.h) * 0.5 + rng() * 320;
    const bx = mx + (rng() - 0.5) * 220;
    const by = at.h / 2 + (rng() - 0.5) * 180;
    const near = Math.min(1, Math.hypot(x1 - mx, y1 - my) / maxR);
    const begin = (1 - near) * 0.5 + rng() * 0.1;
    out.push({ ch: cell.ch, x0: bx + Math.cos(angle) * dist, y0: by + Math.sin(angle) * dist, x1, y1, a0: 0, a1: cell.a, begin, end: Math.min(0.98, begin + 0.34 + rng() * 0.16), seed: Math.floor(rng() * 1e7) });
  });
  return out;
}

function drawGrid(ctx: CanvasRenderingContext2D, g: Grid, at: Place, alpha = 1) {
  g.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell.a <= 0) return;
      ctx.globalAlpha = cell.a * alpha;
      ctx.fillText(cell.ch, at.x + c * at.cw, at.y + r * at.ch);
    }),
  );
  ctx.globalAlpha = 1;
}

function drawParticles(ctx: CanvasRenderingContext2D, ps: Particle[], t: number, sway: number, scorch: number) {
  for (const p of ps) {
    if (t <= p.begin) {
      if (p.a0 > 0) {
        ctx.globalAlpha = p.a0;
        ctx.fillText(p.ch, p.x0, p.y0);
      }
      continue;
    }
    if (t >= p.end) {
      if (p.a1 > 0) {
        ctx.globalAlpha = p.a1;
        ctx.fillText(p.ch, p.x1, p.y1);
      }
      continue;
    }
    const local = (t - p.begin) / (p.end - p.begin);
    const e = easeInOutCubic(local);
    const win = Math.sin(Math.PI * local);
    const x = lerp(p.x0, p.x1, e) + curl(p.seed, local, 0) * sway * win;
    const y = lerp(p.y0, p.y1, e) + curl(p.seed + 1, local, 1) * sway * 0.7 * win;
    const alpha = p.a1 === 0 ? (local < 0.7 ? p.a0 : p.a0 * (1 - (local - 0.7) / 0.3)) : local < 0.25 ? p.a1 * (local / 0.25) : p.a1;
    let ch = p.ch;
    if (scorch > 0 && local > 0.32 && local < 0.72) {
      const pick = Math.imul(p.seed, 2654435761) >>> 0;
      if (((pick >>> 8) % 256) / 255 < scorch) ch = SPARKS[(pick + Math.floor(local * 64)) % SPARKS.length] ?? p.ch;
    }
    ctx.globalAlpha = alpha;
    ctx.fillText(ch, x, y);
  }
  ctx.globalAlpha = 1;
}

/** Where `p` (0–1) falls: resting on a screen, or part way through the change from one to the next. */
function segmentAt(p: number, n: number): { kind: "rest"; index: number } | { kind: "change"; index: number; t: number } {
  const REST = 0.3;
  const total = n * REST + (n - 1);
  let at = clamp01(p) * total;
  for (let i = 0; i < n; i++) {
    if (at <= REST || i === n - 1) return { kind: "rest", index: i };
    at -= REST;
    if (at < 1) return { kind: "change", index: i, t: at };
    at -= 1;
  }
  return { kind: "rest", index: n - 1 };
}
/** Progress at which screen `i` is centred in its rest. */
const restAt = (i: number, n: number) => (n < 2 ? 0 : (i * 1.3 + 0.15) / (n * 0.3 + (n - 1)));

/* ── Component ── */

export function TerminalDisintegrate({ screens, autoPlay = true, sweep = 8000, hold = 900, turbulence = 22, scorch = 0.45, chrome = true, label = "Terminal screens", hint = "Drag or use the arrow keys", className, style }: TerminalDisintegrateProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState(0);
  const [playing, setPlaying] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const settings = useRef({ sweep, hold, turbulence, scorch });
  const playingRef = useRef(false);
  const api = useRef<{ kick: () => void; setTarget: (p: number) => void; target: () => number } | null>(null);
  const n = screens.length;
  const rotating = playing ?? (autoPlay && !reduced);
  // The frame loop reads the latest props through refs, written after each commit.
  useLayoutEffect(() => {
    settings.current = { sweep, hold, turbulence, scorch };
    playingRef.current = rotating && n > 1;
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduced(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);

  useEffect(() => {
    api.current?.kick();
  }, [rotating]);

  useEffect(() => {
    const root = rootRef.current;
    const slider = sliderRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !slider || !canvas || !ctx || n === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cols = Math.max(1, ...screens.map((s) => Math.max(0, ...s.lines.map((l) => Array.from(l).length))));
    const rows = Math.max(1, ...screens.map((s) => s.lines.length));
    const grids = screens.map((s) => toGrid(s.lines, cols, rows));
    let places: Place[] = [];
    let changes: { out: Particle[]; in: Particle[] }[] = [];
    let opening: Particle[] = [];
    let ink = "";
    let w = 0;
    let h = 0;

    const S = { p: 0, target: 0, drawn: -1, enter: reduce || !playingRef.current ? 1 : 0, clock: -settings.current.hold, last: 0, shownScreen: -1, value: -1 };

    const layout = (sw: number, sh: number) => {
      w = sw;
      h = sh;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(sw * dpr);
      canvas.height = Math.round(sh * dpr);
      canvas.style.width = `${sw}px`;
      canvas.style.height = `${sh}px`;
      const cellH = Math.max(6, Math.min(16, Math.floor(Math.min((sh * 0.86) / rows, (sw * 0.92) / (cols * 0.6)) * 100) / 100));
      const cellW = cellH * 0.6;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textBaseline = "top";
      ctx.font = `500 ${cellH * 0.92}px ${getComputedStyle(slider).fontFamily}`;
      const gw = cols * cellW;
      const gh = rows * cellH;
      const slack = Math.max(0, sw - gw);
      // Screens alternate either side of centre on a wide frame, keeping a 32px margin clear of the chrome.
      const offset = Math.max(0, Math.min(slack / 2 - 32, gw * 0.3));
      const y = Math.max(0, (sh - gh) / 2);
      places = grids.map((_, i) => ({ x: sw / 2 + (i % 2 ? offset : -offset) - gw / 2, y, cw: cellW, ch: cellH, w: sw, h: sh }));
      changes = grids.slice(0, -1).map((g, i) => {
        const wind = places[i + 1]!.x >= places[i]!.x ? 1 : -1;
        return { out: outgoing(g, places[i]!, wind, 1337 + i * 977), in: incoming(grids[i + 1]!, places[i + 1]!, wind, 2024 + i * 613) };
      });
      opening = entrance(grids[0]!, places[0]!, 90210);
      S.drawn = -1;
    };

    const readInk = () => {
      ink = getComputedStyle(slider).color;
      S.drawn = -1;
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      const { turbulence: sway, scorch: burn } = settings.current;
      if (S.enter < 1) {
        drawParticles(ctx, opening, S.enter, sway * 2.4, Math.min(1, burn * 1.3));
        return;
      }
      const seg = segmentAt(S.p, n);
      if (seg.kind === "rest") drawGrid(ctx, grids[seg.index]!, places[seg.index]!);
      else if (reduce) {
        drawGrid(ctx, grids[seg.index]!, places[seg.index]!, 1 - seg.t);
        drawGrid(ctx, grids[seg.index + 1]!, places[seg.index + 1]!, seg.t);
      } else {
        const c = changes[seg.index]!;
        drawParticles(ctx, c.out, seg.t, sway, burn);
        drawParticles(ctx, c.in, seg.t, sway, burn);
      }
    };

    const chromeUpdate = () => {
      const value = Math.round(clamp01(S.p) * 100);
      if (value !== S.value) {
        S.value = value;
        slider.setAttribute("aria-valuenow", String(value));
      }
      if (railRef.current) railRef.current.style.transform = `scaleY(${clamp01(S.p)})`;
      const seg = segmentAt(S.p, n);
      const near = seg.kind === "rest" ? seg.index : seg.t < 0.5 ? seg.index : seg.index + 1;
      if (near !== S.shownScreen) {
        S.shownScreen = near;
        setScreen(near);
      }
    };

    let raf = 0;
    let onScreen = true;
    let ready = false;
    let resting = false;

    const tick = (now: number) => {
      raf = 0;
      const dt = S.last ? Math.min(64, now - S.last) : 16.7;
      S.last = now;
      const { sweep: sweepMs, hold: holdMs } = settings.current;
      if (S.enter < 1) {
        S.enter = Math.min(1, S.enter + dt / 2000);
        draw();
        chromeUpdate();
        schedule();
        return;
      }
      if (playingRef.current) {
        const cycle = sweepMs * 2 + holdMs * 2;
        S.clock = (S.clock + dt) % cycle;
        const u = Math.max(0, S.clock);
        S.target = u < sweepMs ? u / sweepMs : u < sweepMs + holdMs ? 1 : u < sweepMs * 2 + holdMs ? 1 - (u - sweepMs - holdMs) / sweepMs : 0;
      }
      const k = 1 - Math.pow(0.88, dt / 16.7);
      S.p = Math.abs(S.target - S.p) < 0.0002 ? S.target : S.p + (S.target - S.p) * k;
      if (Math.abs(S.p - S.drawn) > 0.00005) {
        draw();
        chromeUpdate();
        S.drawn = S.p;
      }
      resting = !playingRef.current && S.p === S.target;
      schedule();
    };

    // The loop runs only while something moves, on screen, in a visible tab.
    const schedule = () => {
      if (raf || !ready || !onScreen || document.visibilityState === "hidden") return;
      if (resting && S.enter >= 1) {
        S.last = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      resting = false;
      if (playingRef.current) S.clock = S.target * settings.current.sweep;
      schedule();
    };
    api.current = {
      kick,
      setTarget: (p) => {
        S.target = clamp01(p);
        if (S.enter < 1) S.enter = 1;
        kick();
      },
      target: () => S.target,
    };

    const begin = () => {
      if (ready) return;
      const r = slider.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      readInk();
      layout(r.width, r.height);
      ready = true;
      draw();
      chromeUpdate();
      kick();
    };

    const ro = new ResizeObserver(([e]) => {
      if (!e || e.contentRect.width < 1) return;
      if (!ready) return begin();
      layout(e.contentRect.width, e.contentRect.height);
      draw();
    });
    ro.observe(slider);
    const offPaper = onPaper(
      () => {
        const r = slider.getBoundingClientRect();
        if (!ready || r.width < 1) return;
        layout(r.width, r.height);
        draw();
      },
      () => canvas,
    );
    const io = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting;
      if (onScreen) kick();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        S.last = 0;
      }
    });
    io.observe(root);
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        S.last = 0;
      } else kick();
    };
    document.addEventListener("visibilitychange", onVis);
    // Theme switches change the glyph colour.
    const mo = new MutationObserver(() => {
      readInk();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    let cancelled = false;
    const fontTimer = window.setTimeout(() => !cancelled && begin(), 800);
    document.fonts?.ready.then(() => !cancelled && begin(), () => {});

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(fontTimer);
      ro.disconnect();
      offPaper();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      api.current = null;
    };
    // Screens are read once per change of their content.
  }, [n, JSON.stringify(screens)]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Input ── */
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const takeOver = () => {
    if (rotating) setPlaying(false);
  };
  const travel = () => {
    const r = sliderRef.current?.getBoundingClientRect();
    return Math.max(420, Math.min(r?.width ?? 420, r?.height ?? 420));
  };

  const current = screens[Math.min(screen, n - 1)];

  return (
    <div ref={rootRef} data-slot="terminal-disintegrate" className={cn("relative isolate h-[440px] w-full overflow-hidden rounded-2xl border border-border bg-card font-mono text-card-foreground", className)} style={style}>
      <div
        ref={sliderRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-valuetext={current ? `${screen + 1} of ${n}, ${current.label}` : undefined}
        onFocus={takeOver}
        onPointerDown={(e) => {
          if (e.button > 0 || dragRef.current) return;
          dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture?.(e.pointerId);
          takeOver();
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || d.id !== e.pointerId || !api.current) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          d.x = e.clientX;
          d.y = e.clientY;
          // Pushing left or up moves forwards, like turning a page.
          api.current.setTarget(api.current.target() + (-dx - dy) / travel());
        }}
        onPointerUp={(e) => dragRef.current?.id === e.pointerId && (dragRef.current = null)}
        onPointerCancel={(e) => dragRef.current?.id === e.pointerId && (dragRef.current = null)}
        onKeyDown={(e) => {
          const a = api.current;
          if (!a) return;
          const k = e.key;
          const step = k === "ArrowRight" || k === "ArrowDown" ? 0.02 : k === "ArrowLeft" || k === "ArrowUp" ? -0.02 : k === "PageDown" ? 0.1 : k === "PageUp" ? -0.1 : 0;
          let to: number | null = step ? a.target() + step : k === "Home" ? 0 : k === "End" ? 1 : null;
          if (/^[1-9]$/.test(k) && Number(k) <= n) to = restAt(Number(k) - 1, n);
          if (to === null) return;
          e.preventDefault();
          takeOver();
          a.setTarget(to);
        }}
        className={cn("absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing", focusRing, "focus-visible:-outline-offset-4")}
      >
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      </div>
      {chrome ? (
        <>
          <p aria-hidden="true" className="pointer-events-none absolute top-3.5 left-4 text-[11px] tracking-[0.2em] uppercase opacity-75">
            {String(screen + 1).padStart(2, "0")} / {String(n).padStart(2, "0")} · {current?.label}
          </p>
          {hint ? (
            <p aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-4 text-[10.5px] tracking-[0.18em] uppercase opacity-75">
              {hint}
            </p>
          ) : null}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-[7%] left-0 w-0.5 bg-current opacity-15" />
          <div ref={railRef} aria-hidden="true" className="pointer-events-none absolute top-[7%] left-0 h-[86%] w-0.5 origin-top scale-y-0 bg-current opacity-80" />
        </>
      ) : null}
      {n > 1 && (chrome || autoPlay) ? (
        <button
          type="button"
          onClick={() => setPlaying(!rotating)}
          aria-label={rotating ? "Pause the sweep" : "Play the sweep"}
          className={cn("absolute top-2 right-2 grid size-8 place-items-center rounded-full opacity-80 hover:bg-current/10 hover:opacity-100", focusRing)}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="currentColor">
            {rotating ? (
              <>
                <rect x="2.5" y="2" width="2.4" height="8" rx="0.8" />
                <rect x="7.1" y="2" width="2.4" height="8" rx="0.8" />
              </>
            ) : (
              <path d="M3.5 2.2v7.6a.6.6 0 0 0 .9.5l6-3.8a.6.6 0 0 0 0-1L4.4 1.7a.6.6 0 0 0-.9.5Z" />
            )}
          </svg>
        </button>
      ) : null}
      {/* The screen on show, as text, for screen readers browsing past the scrubber. */}
      <pre className="sr-only">{current?.lines.join("\n")}</pre>
    </div>
  );
}
