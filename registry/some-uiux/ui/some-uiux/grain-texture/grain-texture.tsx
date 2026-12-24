"use client";
/** @registry name="grain-texture" type="block" title="Grain Texture" description="A fine print grain over a surface, a gradient or a photo, in your theme's ink: still or flickering like film. The riso variant adds a few shapes in spot colours that overprint where they meet, with uneven ink coverage and a key line printed slightly out of register." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#style-risograph.html @3fe7293.

/**
 * GrainTexture: the grain is a small seeded noise tile, drawn once on a canvas per size and seed and shared by every
 * instance on the page, then used as a CSS mask over a layer painted in the ink colour. So the grain follows the
 * theme with no JS (the ink is a CSS colour), and the film flicker is a stepped transform of that layer. The riso
 * shapes are plain boxes placed in percentages (no measuring); a second, clumpier tile masks them for uneven
 * coverage, and they multiply where they overlap (screen in dark mode), like two inks on one sheet.
 */

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, mulberry32, tokenColor, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";

export type GrainVariant = "grain" | "riso";
export type GrainSize = "fine" | "medium" | "coarse";

export interface GrainTextureProps extends Omit<BackgroundProps, "speed"> {
  /** grain: the texture alone. riso: spot-colour shapes under it, overprinted and a little out of register. Default "grain". */
  variant?: GrainVariant;
  /** Size of a grain. Default "medium". */
  grain?: GrainSize;
  /** Film grain: the texture jumps a few times a second. Default false (still). */
  animated?: boolean;
  /** Draw the grain over the children instead of behind them: for a photo or a gradient card. Default false. */
  overlay?: boolean;
  /** Riso spot colours: theme tokens, CSS variables or CSS colours. Default ["var(--su-brand, var(--chart-1))", "chart-5", "chart-4"]. */
  inks?: string[];
  /** How far the key line is printed out of register, in px. Default 3. */
  misregister?: number;
  /** Seed for the grain and the riso layout. Default 9. */
  seed?: number;
}

const TILE = 128;
const SCALE: Record<GrainSize, number> = { fine: 1, medium: 1.25, coarse: 1.75 };

/**
 * The tile store, shared by every instance on the page: finished blob URLs by key, the tiles being made, and the
 * components waiting for them (useSyncExternalStore subscribers). Render only reads `ready`; tiles are made in effects.
 */
const ready = new Map<string, string>();
const making = new Map<string, Promise<string>>();
const listeners = new Set<() => void>();
function subscribeTiles(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const tileKey = (kind: "grain" | "coverage", seed: number, density: number) => `${kind}:${seed}:${density.toFixed(2)}`;

/**
 * A blob URL for a TILE × TILE noise tile as white with varying alpha, made once per kind, seed and density (an empty
 * string where there is no 2D canvas). "grain": continuous fine noise, mostly faint with a few strong specks.
 * "coverage": mostly opaque, with soft clumps where the ink thins out and pinholes where it misses. Browser only.
 */
export function noiseTile(kind: "grain" | "coverage", seed: number, density = 1): Promise<string> {
  const key = tileKey(kind, seed, density);
  const done = ready.get(key);
  if (done !== undefined) return Promise.resolve(done);
  const pending = making.get(key);
  if (pending) return pending;
  const job = drawTile(kind, seed, density).then((url) => {
    ready.set(key, url);
    making.delete(key);
    for (const cb of listeners) cb();
    return url;
  });
  making.set(key, job);
  return job;
}

function drawTile(kind: "grain" | "coverage", seed: number, density: number): Promise<string> {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TILE;
  const ctx = cv.getContext("2d");
  if (!ctx) return Promise.resolve("");
  const img = ctx.createImageData(TILE, TILE);
  const rng = mulberry32(seed);
  // A coarse value-noise lattice (8 × 8, wrapping) for the clumps of the coverage tile.
  const L = 8;
  const lattice = Array.from({ length: L * L }, () => rng());
  const at = (x: number, y: number) => lattice[(((y % L) + L) % L) * L + (((x % L) + L) % L)] ?? 0;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let a: number;
      if (kind === "grain") {
        a = Math.pow(rng(), 6 / density);
      } else {
        const gx = (x / TILE) * L;
        const gy = (y / TILE) * L;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;
        const sx = fx * fx * (3 - 2 * fx);
        const sy = fy * fy * (3 - 2 * fy);
        const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
        const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
        const clump = top + (bottom - top) * sy;
        a = Math.min(1, 0.6 + clump * 0.5) * (rng() < 0.08 ? 0.25 : 1);
      }
      const i = (y * TILE + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  // A short blob URL rather than a data URL, so a page of textured cards does not repeat ~40 KB in every style.
  return new Promise((resolve) => cv.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : ""), "image/png"));
}

/** The riso layout: a few big shapes placed in percentages of the box, seeded. */
const SHAPES = ["circle", "square", "half", "pill", "triangle"] as const;
type RisoShape = { kind: (typeof SHAPES)[number]; x: number; y: number; size: number; rotate: number; ink: number };

export function risoLayout(seed: number, inks: number): RisoShape[] {
  const rng = mulberry32(seed * 7 + 3);
  // Two shapes on the left, two on the right, one low in the middle, so a centred headline stays on paper.
  const slots: [number, number][] = [
    [6, 8],
    [18, 52],
    [70, 6],
    [80, 48],
    [52, 80],
  ];
  return slots.map(([x, y], i) => ({
    kind: SHAPES[Math.floor(rng() * SHAPES.length)] ?? "circle",
    x: x + (rng() - 0.5) * 8,
    y: y + (rng() - 0.5) * 10,
    size: 15 + rng() * 9,
    rotate: Math.round((rng() - 0.5) * 50),
    ink: i % Math.max(1, inks),
  }));
}

const SHAPE_STYLE: Record<RisoShape["kind"], CSSProperties> = {
  circle: { borderRadius: "9999px" },
  square: { borderRadius: "14%" },
  half: { borderRadius: "9999px 9999px 0 0", aspectRatio: "2 / 1" },
  pill: { borderRadius: "9999px", aspectRatio: "2.4 / 1" },
  triangle: { clipPath: "polygon(50% 4%, 96% 92%, 4% 92%)" },
};

const CSS = `
[data-su-bg="grain-texture"] { --su-grain-k: 1; }
.dark [data-su-bg="grain-texture"] { --su-grain-k: 0.6; }
[data-su-bg="grain-texture"] .su-grain-ink { mix-blend-mode: multiply; }
.dark [data-su-bg="grain-texture"] .su-grain-ink { mix-blend-mode: screen; }
[data-su-bg="grain-texture"] [data-animated="true"] { animation: su-grain-jitter 0.9s steps(1, end) infinite; }
@media (forced-colors: active) { [data-su-bg="grain-texture"] .su-grain-layer { display: none; } }
`;

export function GrainTexture({
  variant = "grain",
  grain = "medium",
  animated = false,
  overlay = false,
  inks = ["var(--su-brand, var(--chart-1))", "chart-5", "chart-4"],
  misregister = 3,
  seed = 9,
  density,
  color,
  mask = "none",
  focus,
  intensity,
  paused,
  className,
  style,
  children,
}: GrainTextureProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const k = intensityScale(intensity);
  const d = densityScale(density);
  // Tiles need a canvas, so they are made after mount and render only reads the store: the server, hydration and the
  // first frames show the plain surface. The snapshot is one string of the three URLs, so it is stable between renders.
  const keys = [tileKey("grain", seed, d), tileKey("grain", seed + 101, d), tileKey("coverage", seed + 7, 1)];
  const urls = useSyncExternalStore(
    subscribeTiles,
    () => keys.map((key) => ready.get(key) ?? "").join(" "),
    () => "  ",
  );
  useEffect(() => {
    void noiseTile("grain", seed, d);
    void noiseTile("grain", seed + 101, d);
    void noiseTile("coverage", seed + 7);
  }, [seed, d]);
  const [grainUrl = "", lightUrl = "", coverageUrl = ""] = urls.split(" ");
  // Without a 2D canvas there are no tiles, and no grain (an unmasked ink layer would cover the surface).
  const tile = grainUrl && lightUrl && coverageUrl ? { grain: grainUrl, light: lightUrl, coverage: coverageUrl } : null;

  const px = TILE * (SCALE[grain] ?? SCALE.medium);
  const maskOf = (url: string): CSSProperties => ({ maskImage: `url(${url})`, WebkitMaskImage: `url(${url})`, maskSize: `${px}px ${px}px`, WebkitMaskSize: `${px}px ${px}px`, maskRepeat: "repeat" });
  // The jittering layer is one tile larger than the box on every side, so a shift never shows an edge.
  const specks = tile && (
    <span className="su-grain-layer absolute inset-0 overflow-hidden" aria-hidden="true">
      <span data-animated={animated && live} className="absolute" style={{ inset: -px, "--su-grain-px": `${px}px` } as CSSProperties}>
        <span className="absolute inset-0" style={{ ...maskOf(tile.grain), background: tokenColor(color), opacity: `calc(${Math.min(1, 0.3 * k)} * var(--su-grain-k, 1))` }} />
        <span className="absolute inset-0" style={{ ...maskOf(tile.light), background: "var(--background)", opacity: Math.min(1, 0.25 * k) }} />
      </span>
    </span>
  );
  const shapes = variant === "riso" ? risoLayout(seed, inks.length) : [];
  const shift = Math.max(0, Math.min(12, misregister));

  return (
    <BackgroundFrame
      ref={root}
      name="grain-texture"
      live={live}
      mask={mask}
      focus={focus}
      css={CSS}
      className={className}
      style={style}
      layer={
        <>
          {variant === "riso" && (
            <>
              <span className="su-grain-layer absolute inset-0" style={tile ? maskOf(tile.coverage) : undefined}>
                {shapes.map((s, i) => (
                  <span
                    key={i}
                    className="su-grain-ink absolute"
                    style={{
                      ...SHAPE_STYLE[s.kind],
                      left: `${s.x}%`,
                      top: `${s.y}%`,
                      width: `clamp(80px, ${s.size}%, 280px)`,
                      aspectRatio: SHAPE_STYLE[s.kind].aspectRatio ?? "1",
                      transform: `rotate(${s.rotate}deg)`,
                      background: tokenColor(inks[s.ink], "chart-1"),
                      opacity: Math.min(1, 0.78 * Math.max(0.4, k)),
                    }}
                  />
                ))}
              </span>
              {/* The key line: the same shapes outlined in the ink colour, printed a few px out of register. */}
              <span className="su-grain-layer absolute inset-0" style={{ transform: `translate(${shift}px, ${-shift * 0.6}px)` }}>
                {shapes.map((s, i) =>
                  s.kind === "triangle" ? null : (
                    <span
                      key={i}
                      className="absolute"
                      style={{
                        ...SHAPE_STYLE[s.kind],
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        width: `clamp(80px, ${s.size}%, 280px)`,
                        aspectRatio: SHAPE_STYLE[s.kind].aspectRatio ?? "1",
                        transform: `rotate(${s.rotate}deg)`,
                        border: `1.5px solid color-mix(in oklab, ${tokenColor(color)} ${Math.round(55 * Math.min(1, k))}%, transparent)`,
                      }}
                    />
                  ),
                )}
              </span>
            </>
          )}
          {!overlay && specks}
        </>
      }
    >
      {children}
      {overlay && <span className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]">{specks}</span>}
    </BackgroundFrame>
  );
}
