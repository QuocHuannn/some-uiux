"use client";
/** @registry name="isometric-grid" type="block" title="Isometric Grid" description="Isometric graph paper behind your content: a 30° lattice of lines, triangles or dots, with a few outlined blocks standing on it that rise in when it comes into view and now and then move to a new spot. One SVG pattern; the blocks keep clear of a centred headline." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#style-isometric-3d.html @3fe7293.

/**
 * IsometricGrid: the lattice is one SVG <pattern> (a tile W = s·√3 wide and H = s tall holding both diagonals, plus
 * the verticals for "triangles" or the lattice points for "dots"), so it costs the same at any size. Blocks are
 * isometric prisms standing on lattice diamonds: a top face and two sides in the ink at three strengths (one or two
 * in the accent), with hairline edges. They rise in with a short CSS animation, and with `rotate` one block at a
 * time fades out and comes back on another diamond. No animation loop; the only timer runs while on screen.
 */

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, mulberry32, speedScale, tokenColor, withAlpha, type BackgroundProps, type BgFocus } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";

export type IsoVariant = "lines" | "triangles" | "dots";

/** A block on the lattice: the diamond's column and row, and its height in cells (1 to 4). */
export interface IsoBlock {
  col: number;
  row: number;
  height: number;
  accent?: boolean;
}

export interface IsometricGridProps extends BackgroundProps {
  /** Edge of one lattice cell in px, before density. Default 26. */
  cell?: number;
  /** lines: the two 30° families (diamonds). triangles: plus verticals. dots: the lattice points only. Default "lines". */
  variant?: IsoVariant;
  /** Blocks standing on the lattice: how many to place (seeded, kept clear of the focus zone), or your own list. 0 for none. Default 6. */
  blocks?: number | IsoBlock[];
  /** Colour of the accent blocks, like `color`. Default the theme's `--su-brand`, else "chart-1". */
  accent?: string;
  /** How many of the placed blocks take the accent colour. Default 1. */
  lit?: number;
  /** The colour under the grid (your section or card fill). Block faces are mixed into it, so they are solid and hide what is behind them. Default "background". */
  surface?: string;
  /** Move one block to a new diamond every few seconds: true = every 3.5 s (divided by speed), or a number of seconds. Default false. */
  rotate?: boolean | number;
  /** Line width in px. Default 1. */
  strokeWidth?: number;
  /** Seed for the placed blocks. Default 3. */
  seed?: number;
}

const SQRT3 = Math.sqrt(3);

/** Pixel centre of diamond (col, row): rows step by half a cell, odd rows sit half a tile to the left. */
export function diamondCenter(col: number, row: number, s: number): [number, number] {
  const w = s * SQRT3;
  return [(col + (row % 2 ? 0 : 0.5)) * w, (row * s) / 2];
}

/**
 * Whether a block spanning `top`..`bottom` (fractions of the box height) at `u` across reaches into the quiet zone
 * `focus` keeps for your content. Narrow boxes wrap their copy across the whole width, so there the zone is a band.
 */
function inFocus(u: number, top: number, bottom: number, focus: BgFocus, narrow: boolean): boolean {
  const band = (lo: number, hi: number) => bottom > lo && top < hi;
  if (focus === "band") return band(0.24, 0.78);
  if (focus !== "center") return false;
  if (narrow) return band(0.2, 0.82);
  return [top, (top + bottom) / 2, bottom].some((v) => ((u - 0.5) / 0.3) ** 2 + ((v - 0.5) / 0.34) ** 2 < 1);
}

/**
 * `count` blocks on a cols × rows diamond lattice, at least two tiles apart (also from `avoid`), out of the focus zone,
 * with heights 1 to 3 and the first `lit` in the accent. Deterministic for a seed.
 */
export function placeBlocks(cols: number, rows: number, count: number, lit: number, seed: number, focus: BgFocus, narrow = false, avoid: IsoBlock[] = []): IsoBlock[] {
  const rng = mulberry32(seed);
  const out: IsoBlock[] = [];
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const col = Math.floor(rng() * cols);
    const height = 1 + Math.floor(rng() * 3);
    // A block reaches 2 rows up per unit of height (plus half a diamond): keep its top inside the box.
    const min = 2 * height + 2;
    const row = min + Math.floor(rng() * Math.max(1, rows - min));
    if (inFocus((col + 0.5) / cols, (row - 2 * height - 1) / rows, (row + 1) / rows, focus, narrow)) continue;
    if ([...out, ...avoid].some((b) => Math.abs(b.col - col) < 2 && Math.abs(b.row - row) < 8)) continue;
    out.push({ col, row, height, accent: out.length < lit });
  }
  return out;
}

/** The three visible faces of a prism standing on diamond (cx, cy), `z` px tall: top, left and right, as point lists. */
export function prismFaces(cx: number, cy: number, s: number, z: number): [string, string, string] {
  const hw = (s * SQRT3) / 2;
  const hh = s / 2;
  const p = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
  const top = [p(cx, cy - hh - z), p(cx + hw, cy - z), p(cx, cy + hh - z), p(cx - hw, cy - z)].join(" ");
  const left = [p(cx - hw, cy - z), p(cx, cy + hh - z), p(cx, cy + hh), p(cx - hw, cy)].join(" ");
  const right = [p(cx, cy + hh - z), p(cx + hw, cy - z), p(cx + hw, cy), p(cx, cy + hh)].join(" ");
  return [top, left, right];
}

const CSS = `
[data-su-bg="isometric-grid"] .su-iso-block { transition: opacity 0.6s var(--su-ease-out), transform 0.6s var(--su-ease-out); }
[data-su-bg="isometric-grid"] [data-intro="true"] .su-iso-block { animation: su-iso-rise 0.7s var(--su-ease-out) backwards; animation-delay: calc(var(--su-iso-i, 0) * 90ms + 150ms); }
[data-su-bg="isometric-grid"] .su-iso-block[data-off="true"] { opacity: 0; transform: translateY(10px); }
@media (prefers-reduced-motion: reduce) { [data-su-bg="isometric-grid"] .su-iso-block { transition: none; } }
.dark [data-su-bg="isometric-grid"] { --su-iso-k: 2.2; }
`;

export function IsometricGrid({
  density,
  speed,
  color,
  mask = "radial",
  focus = "none",
  intensity,
  paused,
  cell = 26,
  variant = "lines",
  blocks = 6,
  accent = "var(--su-brand, var(--chart-1))",
  surface = "background",
  lit = 1,
  rotate = false,
  strokeWidth = 1,
  seed = 3,
  className,
  style,
  children,
}: IsometricGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const s = Math.max(10, Math.round(cell / Math.sqrt(densityScale(density))));
  const w = s * SQRT3;
  const k = intensityScale(intensity);
  const sp = speedScale(speed);
  const ink = tokenColor(color);
  const acc = tokenColor(accent, "chart-1");
  const sw = Math.max(0.5, strokeWidth);
  const id = `su-iso-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  // The diamond lattice that fits the box; blocks are only placed once it is measured (nothing to place on the server).
  const [dims, setDims] = useState<{ cols: number; rows: number } | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (!e) return;
      const cols = Math.max(1, Math.floor(e.contentRect.width / w));
      const rows = Math.max(1, Math.floor(e.contentRect.height / (s / 2)));
      setDims((d) => (d && d.cols === cols && d.rows === rows ? d : { cols, rows }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, s]);

  const initial = useMemo(() => {
    if (Array.isArray(blocks)) return blocks;
    if (!dims || blocks <= 0) return [];
    return placeBlocks(dims.cols, dims.rows, Math.min(24, Math.floor(blocks)), Math.max(0, lit), seed, focus, dims.cols * w < 640);
  }, [blocks, dims, lit, seed, focus, w]);
  const [placed, setPlaced] = useState(initial);
  const [off, setOff] = useState(-1);
  const current = useRef(placed);
  useEffect(() => {
    current.current = placed;
  }, [placed]);
  // A new layout (other size, seed or list) replaces the placed blocks during render, not in an effect.
  const [shown, setShown] = useState(initial);
  if (shown !== initial) {
    setShown(initial);
    setPlaced(initial);
    setOff(-1);
  }

  // The blocks rise in once, the first time they are on screen; then the animation is dropped, so a later change of
  // the list never replays it.
  const [introDone, setIntroDone] = useState(false);
  const count = placed.length;
  useEffect(() => {
    if (introDone || !live || !count) return;
    const t = window.setTimeout(() => setIntroDone(true), 1000 + count * 90);
    return () => window.clearTimeout(t);
  }, [introDone, live, count]);

  // Rotation: one block fades out, moves to a free diamond, fades back in.
  const every = rotate === true ? 3.5 : typeof rotate === "number" ? rotate : 0;
  useEffect(() => {
    if (!every || !live || !introDone || sp === 0 || !dims || Array.isArray(blocks)) return;
    const rng = mulberry32(seed * 17 + 5);
    let fade = 0;
    const timer = window.setInterval(() => {
      const cur = current.current;
      if (!cur.length) return;
      const at = Math.floor(rng() * cur.length);
      // A free diamond away from every block, the moving one included, so the move is visible.
      const [next] = placeBlocks(dims.cols, dims.rows, 1, 0, Math.floor(rng() * 1e9), focus, dims.cols * w < 640, cur);
      if (!next) return;
      setOff(at);
      fade = window.setTimeout(() => {
        setPlaced((c) => c.map((b, i) => (i === at ? { ...next, accent: b.accent } : b)));
        setOff(-1);
      }, 650);
    }, (every * 1000) / sp);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(fade);
    };
  }, [every, live, introDone, sp, dims, blocks, seed, focus, w]);

  const line = withAlpha(ink, 0.16 * k);
  const under = tokenColor(surface, "background");
  const half = sw / 2;
  // Placed blocks never overlap, so they keep a stable DOM order (a moved block fades in place). Your own list may
  // overlap: it is painted back to front (higher rows first).
  const order = placed.map((b, i) => ({ b, i }));
  if (Array.isArray(blocks)) order.sort((a, z) => a.b.row - z.b.row || a.b.col - z.b.col);
  return (
    <BackgroundFrame
      ref={root}
      name="isometric-grid"
      live={live}
      mask={mask}
      focus={focus}
      css={CSS}
      className={className}
      style={style}
      layer={
        <svg className="absolute inset-0 size-full" aria-hidden="true" data-intro={!introDone}>
          <defs>
            <pattern id={id} width={w} height={s} patternUnits="userSpaceOnUse">
              {variant === "dots" ? (
                <g fill={withAlpha(ink, 0.34 * k)}>
                  {[
                    [0, 0],
                    [w, 0],
                    [0, s],
                    [w, s],
                    [w / 2, s / 2],
                  ].map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r={Math.max(1, sw * 1.1)} />
                  ))}
                </g>
              ) : (
                <g stroke={line} strokeWidth={sw} fill="none">
                  {/* Each diagonal runs past the tile so neighbouring tiles join without a seam. */}
                  <path d={`M${-w} ${-s}L${2 * w} ${2 * s}M${-w} ${2 * s}L${2 * w} ${-s}`} />
                  {variant === "triangles" && <path d={`M${half} 0V${s}M${w / 2} 0V${s}`} shapeRendering="crispEdges" />}
                </g>
              )}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
          {order.map(({ b, i }, n) => {
            const [cx, cy] = diamondCenter(b.col, b.row, s);
            const z = Math.min(4, Math.max(1, Math.round(b.height))) * s;
            const [top, left, right] = prismFaces(cx, cy, s, z);
            const c = b.accent ? acc : ink;
            const a = b.accent ? [0.42, 0.3, 0.18] : [0.12, 0.075, 0.035];
            // Faces and edges go through --su-iso-k (stronger in dark mode, where faint faces vanish into the lattice), in CSS
            // so a theme switch needs no re-render.
            const mix = (alpha: number, base: string) => `color-mix(in oklab, ${c} min(100%, calc(${Math.round(alpha * k * 1000) / 10}% * var(--su-iso-k, 1))), ${base})`;
            return (
              <g key={i} className="su-iso-block" data-off={off === i} style={{ "--su-iso-i": n } as CSSProperties}>
                <g style={{ stroke: mix(b.accent ? 0.75 : 0.36, "transparent") }} strokeWidth={sw} strokeLinejoin="round">
                  <polygon points={left} style={{ fill: mix(a[1], under) }} />
                  <polygon points={right} style={{ fill: mix(a[2], under) }} />
                  <polygon points={top} style={{ fill: mix(a[0], under) }} />
                </g>
              </g>
            );
          })}
        </svg>
      }
    >
      {children}
    </BackgroundFrame>
  );
}
