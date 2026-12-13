"use client";
/** @registry name="memphis-pattern" type="block" title="Memphis Pattern" description="Playful geometric confetti behind your content: squiggles, zigzags, triangles, rings, dot grids, crosses and half discs in your theme colours with bold outlines, scattered on a seeded jittered grid, popping in on first view and bobbing gently. SVG, kept clear of a centred headline." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#style-memphis.html @3fe7293.

/**
 * MemphisPattern: one shape per cell of a jittered grid (some cells left empty), each with its own seeded kind,
 * colour, size and angle, so the scatter looks hand-placed but never clumps. Cells in the focus zone stay empty.
 * Each shape pops in once (a scale with a little overshoot) and then bobs on its own slow CSS loop. Everything is
 * transform and opacity; it pauses offscreen, in hidden tabs and with reduced motion (the shapes are just there).
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, mulberry32, speedScale, tokenColor, withAlpha, type BackgroundProps, type BgFocus } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";

export const MEMPHIS_SHAPES = ["squiggle", "zigzag", "triangle", "ring", "disc", "dots", "cross", "half"] as const;
export type MemphisShape = (typeof MEMPHIS_SHAPES)[number];

/** The default fill colours: the colourful chart tokens. */
export const MEMPHIS_COLORS = ["chart-1", "chart-3", "chart-4", "chart-5"];

export interface MemphisPatternProps extends BackgroundProps {
  /** Fill colours: theme tokens, CSS variables or CSS colours. Default MEMPHIS_COLORS. */
  colors?: string[];
  /** Which shapes to use. Default all of MEMPHIS_SHAPES. */
  shapes?: MemphisShape[];
  /** Bold outlines in the ink (`color`) round filled shapes. Default true. */
  outline?: boolean;
  /** Size of the shapes, 0.5 to 2. Default 1. */
  size?: number;
  /** Seed for the scatter. Change it to shuffle. Default 4. */
  seed?: number;
}

export interface MemphisPiece {
  kind: MemphisShape;
  x: number;
  y: number;
  size: number;
  rotate: number;
  color: number;
  /** Bob: offset in px and turn in degrees at the far end, loop length in s, and start offset in s. */
  bob: [number, number, number, number, number];
}

/** Whether a point (fractions of the box) is in the quiet zone. Narrow boxes wrap their copy wider, so the zone widens. */
function inFocus(u: number, v: number, focus: BgFocus, narrow: boolean): boolean {
  if (focus === "center") return ((u - 0.5) / (narrow ? 0.62 : 0.34)) ** 2 + ((v - 0.5) / (narrow ? 0.34 : 0.38)) ** 2 < 1;
  if (focus === "band") return v > 0.24 && v < 0.78;
  return false;
}

/** One piece per filled cell of a jittered grid over width × height, out of the focus zone. Deterministic for a seed. */
export function memphisLayout(width: number, height: number, cell: number, kinds: readonly MemphisShape[], colors: number, seed: number, focus: BgFocus): MemphisPiece[] {
  const rng = mulberry32(seed * 101 + 13);
  const cols = Math.max(1, Math.round(width / cell));
  const rows = Math.max(1, Math.round(height / cell));
  const cw = width / cols;
  const ch = height / rows;
  const out: MemphisPiece[] = [];
  let last = -1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const skip = rng() < 0.3;
      const jx = (rng() - 0.5) * 0.5;
      const jy = (rng() - 0.5) * 0.5;
      const x = (c + 0.5 + jx) * cw;
      const y = (r + 0.5 + jy) * ch;
      if (skip || inFocus(x / width, y / height, focus, width < 640)) continue;
      // Never the same colour twice in a row, so neighbours along a row differ.
      let color = Math.floor(rng() * colors);
      if (colors > 1 && color === last) color = (color + 1) % colors;
      last = color;
      out.push({
        kind: kinds[Math.floor(rng() * kinds.length)] ?? "disc",
        x,
        y,
        size: Math.min(cw, ch) * (0.34 + rng() * 0.16),
        rotate: Math.round((rng() - 0.5) * 70),
        color,
        bob: [(rng() - 0.5) * 10, (rng() - 0.5) * 10, (rng() - 0.5) * 16, 5 + rng() * 5, -rng() * 10],
      });
    }
  }
  return out;
}

/** The shape drawn round (0, 0) in a box `s` px wide. */
function Shape({ kind, s, fill, ink, outline }: { kind: MemphisShape; s: number; fill: string; ink: string; outline: boolean }): ReactNode {
  const h = s / 2;
  const line = Math.max(2, s * 0.1);
  const edge = outline ? { stroke: ink, strokeWidth: Math.max(1.5, s * 0.06), strokeLinejoin: "round" as const } : {};
  switch (kind) {
    case "squiggle": {
      const q = s / 4;
      return <path d={`M${-h} 0q${q / 2} ${-q} ${q} 0t${q} 0t${q} 0t${q} 0`} fill="none" stroke={fill} strokeWidth={line} strokeLinecap="round" />;
    }
    case "zigzag": {
      const q = s / 5;
      const pts = Array.from({ length: 6 }, (_, i) => `${-h + i * q},${i % 2 ? -q * 0.7 : q * 0.7}`).join(" ");
      return <polyline points={pts} fill="none" stroke={fill} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" />;
    }
    case "triangle":
      return <polygon points={`0,${-h * 0.9} ${h},${h * 0.8} ${-h},${h * 0.8}`} fill={fill} {...edge} />;
    case "ring":
      return <circle r={h - line / 2} fill="none" stroke={fill} strokeWidth={line * 1.3} />;
    case "disc":
      return <circle r={h * 0.8} fill={fill} {...edge} />;
    case "half":
      return <path d={`M${-h} ${h * 0.35}A${h} ${h} 0 0 1 ${h} ${h * 0.35}Z`} fill={fill} {...edge} />;
    case "cross": {
      const a = h * 0.7;
      return <path d={`M${-a} ${-a}L${a} ${a}M${a} ${-a}L${-a} ${a}`} stroke={fill} strokeWidth={line} strokeLinecap="round" />;
    }
    case "dots": {
      const g = s / 3;
      return (
        <g fill={outline ? ink : fill}>
          {[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => <circle key={`${i}${j}`} cx={i * g} cy={j * g} r={Math.max(1.5, s * 0.06)} />))}
        </g>
      );
    }
  }
}

const CSS = `
[data-su-bg="memphis-pattern"] .su-mp-pop, [data-su-bg="memphis-pattern"] .su-mp-bob { transform-box: fill-box; transform-origin: center; }
[data-su-bg="memphis-pattern"] [data-intro="true"] .su-mp-pop { animation: su-memphis-pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) backwards; animation-delay: calc(var(--su-mp-i) * 28ms + 100ms); }
[data-su-bg="memphis-pattern"] [data-still="false"] .su-mp-bob { animation: su-memphis-bob calc(var(--su-mp-t) / var(--su-mp-speed)) ease-in-out var(--su-mp-d) infinite alternate; }
`;

export function MemphisPattern({
  density,
  speed,
  color,
  mask = "edges",
  focus = "none",
  intensity,
  paused,
  colors = MEMPHIS_COLORS,
  shapes = [...MEMPHIS_SHAPES],
  outline = true,
  size = 1,
  seed = 4,
  className,
  style,
  children,
}: MemphisPatternProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const sp = speedScale(speed);
  const k = intensityScale(intensity);
  const cell = Math.round((96 * Math.min(2, Math.max(0.5, size))) / Math.sqrt(densityScale(density)));
  const ink = tokenColor(color);
  const fills = (colors.length ? colors : MEMPHIS_COLORS).map((c) => tokenColor(c, "chart-1"));
  const kinds = shapes.length ? shapes : MEMPHIS_SHAPES;
  const kindKey = kinds.join(",");

  // Laid out in px once the box is measured (nothing on the server), and again when it changes size.
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (!e) return;
      const w = Math.round(e.contentRect.width);
      const h = Math.round(e.contentRect.height);
      setBox((b) => (b && Math.abs(b.w - w) < 8 && Math.abs(b.h - h) < 8 ? b : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pieces = useMemo(
    () => (box ? memphisLayout(box.w, box.h, Math.max(40, cell), kindKey.split(",") as MemphisShape[], fills.length, seed, focus) : []),
    [box, cell, kindKey, fills.length, seed, focus],
  );

  // The pop-in runs once, the first time the pattern is on screen; later reshuffles appear at once.
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    if (introDone || !live || !pieces.length) return;
    const t = window.setTimeout(() => setIntroDone(true), 900 + pieces.length * 28);
    return () => window.clearTimeout(t);
  }, [introDone, live, pieces.length]);

  return (
    <BackgroundFrame
      ref={root}
      name="memphis-pattern"
      live={live}
      mask={mask}
      focus={focus}
      css={CSS}
      className={className}
      style={style}
      layer={
        <svg className="absolute inset-0 size-full" aria-hidden="true" data-intro={!introDone} data-still={sp === 0} style={{ "--su-mp-speed": sp || 1, opacity: Math.min(1, 0.9 * k) } as CSSProperties}>
          {pieces.map((p, i) => (
            <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
              <g
                className="su-mp-bob"
                style={
                  {
                    "--su-mp-x": `${p.bob[0].toFixed(1)}px`,
                    "--su-mp-y": `${p.bob[1].toFixed(1)}px`,
                    "--su-mp-r": `${p.bob[2].toFixed(1)}deg`,
                    "--su-mp-t": `${p.bob[3].toFixed(2)}s`,
                    "--su-mp-d": `${p.bob[4].toFixed(2)}s`,
                  } as CSSProperties
                }
              >
                <g className="su-mp-pop" style={{ "--su-mp-i": i } as CSSProperties}>
                  <g transform={`rotate(${p.rotate})`}>
                    <Shape kind={p.kind} s={p.size} fill={fills[p.color] ?? fills[0] ?? "var(--chart-1)"} ink={withAlpha(ink, 0.9)} outline={outline} />
                  </g>
                </g>
              </g>
            </g>
          ))}
        </svg>
      }
    >
      {children}
    </BackgroundFrame>
  );
}
