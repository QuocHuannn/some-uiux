"use client";
/** @registry part-of="window-blinds" */
// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/blocks/backgrounds/window-blinds.tsx and window-blinds-utils.ts (v0.15.0, the pure-CSS rebuild).
/**
 * The CSS renderer of Window Blinds: no WebGL. Perspective Venetian blind bands, three layers of swaying leaf shadows,
 * a plaster grain, an optional deckle edge, and a day → sunset → night sweep when the time changes. Everything moves
 * with transforms and opacity, pauses offscreen and in hidden tabs, and stands still under reduced motion.
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { cn } from "@/lib/some-uiux/utils";
import { BackgroundFrame } from "./background-frame";
import { watchTheme } from "./bg-canvas";
import { intensityScale, mulberry32, speedScale, type BgFocus, type BgMask } from "./bg-utils";
import { clamp, type WindowBlindsEdge } from "./window-blinds-utils";

/** Lighting for the CSS renderer. "auto" is day in light mode and night in dark mode. */
export type WindowBlindsTime = "auto" | "day" | "sunset" | "night";
type Lit = "day" | "sunset" | "night";

export interface WindowBlindsCssProps {
  time?: WindowBlindsTime;
  leaves?: boolean;
  slats?: number;
  openness?: number;
  softness?: number;
  wind?: number;
  edge?: WindowBlindsEdge;
  speed?: number;
  intensity?: number;
  mask?: BgMask;
  focus?: BgFocus;
  paused?: boolean;
  seed?: number;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/* ── Pure helpers ── */

/** Wall gradient and the glow from the window (upper right) per lighting. Fixed colours: they paint light, not UI. */
const MOODS: Record<Lit, { wall: string; glow: string }> = {
  day: {
    wall: "radial-gradient(ellipse 96% 88% at 14% 12%, #FAF7F1 0%, #F5EFE3 42%, #ECE0CC 76%, #E4D2B5 100%)",
    glow: "radial-gradient(ellipse 68% 64% at 86% 10%, rgb(255 251 240 / 0.42) 0%, rgb(250 236 206 / 0.14) 54%, transparent 100%)",
  },
  sunset: {
    wall: "radial-gradient(ellipse 92% 90% at 14% 16%, #CE8643 0%, #B4703A 34%, #7E5942 70%, #503D35 100%)",
    glow: "radial-gradient(ellipse 66% 62% at 88% 18%, rgb(248 186 106 / 0.34) 0%, rgb(214 134 66 / 0.14) 55%, transparent 100%)",
  },
  night: {
    wall: "radial-gradient(ellipse 96% 92% at 16% 18%, #0B1420 0%, #0E1929 48%, #132236 82%, #172A42 100%)",
    glow: "radial-gradient(ellipse 62% 58% at 88% 20%, rgb(118 164 218 / 0.14) 0%, rgb(64 102 152 / 0.06) 56%, transparent 100%)",
  },
};

/** The blind rig tilts flatter as the sun drops. */
const RIG: Record<Lit, string> = {
  day: "perspective(920px) rotate(-21deg) skewX(-24deg)",
  sunset: "perspective(920px) rotate(-11deg) skewX(-16deg) translate3d(2%, 5%, 0)",
  night: "perspective(920px) rotate(-13deg) skewX(-18deg) translate3d(3%, 4%, 0)",
};

const LEAF = { day: { fill: "#6D5942", alpha: 0.155 }, sunset: { fill: "#3D261A", alpha: 0.25 }, night: { fill: "#040A13", alpha: 0.42 } } satisfies Record<Lit, { fill: string; alpha: number }>;

const BLINDS_MASK = "linear-gradient(108deg, transparent 6%, rgb(0 0 0 / 0.24) 28%, rgb(0 0 0 / 0.78) 54%, #000 78%, rgb(0 0 0 / 0.92) 100%)";

/**
 * One repeating band per slat. By day the closed part of each slat is a soft warm shadow; at sunset and night the
 * open part is a narrow lit slit (warm or cool) on a darker wall. Feathered edges stand in for the penumbra.
 */
export function slatGradient(slats: number, openness: number, lit: Lit): string {
  const period = 100 / slats;
  const feather = period * 0.08;
  const p = period.toFixed(3);
  const s0 = feather.toFixed(2);
  if (lit === "day") {
    const shade = clamp(1 - openness, 0.12, 0.82) * period;
    const s1 = Math.max(feather + 0.1, shade - feather).toFixed(2);
    const s2 = (shade + feather).toFixed(2);
    return `repeating-linear-gradient(180deg, transparent 0%, rgb(92 74 52 / 0.19) ${s0}%, rgb(92 74 52 / 0.21) ${s1}%, transparent ${s2}%, transparent ${p}%)`;
  }
  const slit = (lit === "sunset" ? clamp(openness * 0.42, 0.08, 0.46) : clamp(openness * 0.34, 0.07, 0.38)) * period;
  const edge = lit === "sunset" ? "rgb(252 198 128 / 0.36)" : "rgb(146 190 242 / 0.17)";
  const core = lit === "sunset" ? "rgb(255 218 158 / 0.48)" : "rgb(174 212 252 / 0.23)";
  const mid = (slit * 0.5).toFixed(2);
  const s1 = Math.max(feather + 0.1, slit - feather).toFixed(2);
  const s2 = (slit + feather).toFixed(2);
  return `repeating-linear-gradient(180deg, transparent 0%, ${edge} ${s0}%, ${core} ${mid}%, ${edge} ${s1}%, transparent ${s2}%, transparent ${p}%)`;
}

/** A torn-paper outline in object-bounding-box units (0..1), seeded so it is the same on the server and the client. */
export function decklePolygon(seed: number): string {
  const rng = mulberry32(seed * 73 + 193);
  const [x0, y0, x1, y1] = [0.036, 0.044, 0.964, 0.956];
  const jitter = 0.0075;
  const pts: string[] = [];
  const push = (x: number, y: number) => pts.push(`${x.toFixed(4)},${y.toFixed(4)}`);
  for (let i = 0; i <= 44; i++) push(x0 + ((x1 - x0) * i) / 44, y0 + (rng() - 0.5) * jitter);
  for (let i = 1; i <= 30; i++) push(x1 + (rng() - 0.5) * jitter, y0 + ((y1 - y0) * i) / 30);
  for (let i = 1; i <= 44; i++) push(x1 - ((x1 - x0) * i) / 44, y1 + (rng() - 0.5) * jitter);
  for (let i = 1; i < 30; i++) push(x0 + (rng() - 0.5) * jitter, y1 - ((y1 - y0) * i) / 30);
  return pts.join(" ");
}

// Three sway loops on prime periods (13s, 17s, 23s) so the layers never fall into step. Everything is gated by the
// shared motion gate (offscreen, hidden tab, paused, reduced motion) through data-live on the frame.
const CSS = `
@keyframes su-wbc-sway-a {
  0% { transform: translate3d(0, 0, 0) rotate(calc(-1.8deg * var(--su-wbc-wind))); }
  50% { transform: translate3d(calc(-10px * var(--su-wbc-wind)), calc(5px * var(--su-wbc-wind)), 0) rotate(calc(2.1deg * var(--su-wbc-wind))); }
  100% { transform: translate3d(calc(4px * var(--su-wbc-wind)), calc(-3px * var(--su-wbc-wind)), 0) rotate(calc(-1.4deg * var(--su-wbc-wind))); }
}
@keyframes su-wbc-sway-b {
  0% { transform: translate3d(0, 0, 0) rotate(calc(1.6deg * var(--su-wbc-wind))); }
  50% { transform: translate3d(calc(8px * var(--su-wbc-wind)), calc(-6px * var(--su-wbc-wind)), 0) rotate(calc(-2deg * var(--su-wbc-wind))); }
  100% { transform: translate3d(calc(-5px * var(--su-wbc-wind)), calc(4px * var(--su-wbc-wind)), 0) rotate(calc(1.3deg * var(--su-wbc-wind))); }
}
@keyframes su-wbc-sway-c {
  0% { transform: translate3d(0, 0, 0) rotate(calc(-1.1deg * var(--su-wbc-wind))); }
  50% { transform: translate3d(calc(-6px * var(--su-wbc-wind)), calc(4px * var(--su-wbc-wind)), 0) rotate(calc(1.5deg * var(--su-wbc-wind))); }
  100% { transform: translate3d(calc(5px * var(--su-wbc-wind)), calc(-2px * var(--su-wbc-wind)), 0) rotate(calc(-0.9deg * var(--su-wbc-wind))); }
}
@keyframes su-wbc-dusk { 0% { opacity: 0; } 38% { opacity: 0.96; } 54% { opacity: 0.92; } 100% { opacity: 0; } }
@keyframes su-wbc-dawn { 0% { opacity: 0; } 36% { opacity: 0.78; } 52% { opacity: 0.62; } 100% { opacity: 0; } }
[data-su-bg="window-blinds-css"] .su-wbc-fade { transition: opacity 1.35s var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)); }
[data-su-bg="window-blinds-css"] .su-wbc-rig { transition: transform 1.4s var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)); }
[data-su-bg="window-blinds-css"] .su-wbc-a { transform-origin: 96% 8%; animation: su-wbc-sway-a var(--su-wbc-a) var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)) infinite alternate; }
[data-su-bg="window-blinds-css"] .su-wbc-b { transform-origin: 100% 34%; animation: su-wbc-sway-b var(--su-wbc-b) var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)) infinite alternate; }
[data-su-bg="window-blinds-css"] .su-wbc-c { transform-origin: 90% 14%; animation: su-wbc-sway-c var(--su-wbc-c) var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)) infinite alternate; }
[data-su-bg="window-blinds-css"] .su-wbc-dusk { animation: su-wbc-dusk 1.4s var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)) both; }
[data-su-bg="window-blinds-css"] .su-wbc-dawn { animation: su-wbc-dawn 1.4s var(--su-ease-inout, cubic-bezier(.65, 0, .35, 1)) both; }
@media (prefers-reduced-motion: reduce) {
  [data-su-bg="window-blinds-css"] .su-wbc-fade, [data-su-bg="window-blinds-css"] .su-wbc-rig { transition-duration: 0ms; }
}
`;

/* ── Leaf shadows (our own silhouettes kept from the source; 1000×700 box, reaching in from the right) ── */

function LeavesNear({ fill }: { fill: string }) {
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMaxYMin slice" className="size-full">
      <g fill={fill}>
        <path d="M1020,-20 C880,68 745,168 598,295 C565,322 532,350 494,380 L503,389 C542,359 576,331 610,304 C756,178 890,78 1030,-8 Z" />
        <path d="M842,96 C756,88 662,102 572,138 L576,147 C664,113 755,100 840,108 Z" />
        <path d="M915,44 C865,12 812,10 778,34 C818,52 870,58 915,44 Z" />
        <path d="M882,78 C918,128 924,185 896,228 C868,186 862,130 882,78 Z" />
        <path d="M828,118 C774,94 714,98 672,130 C720,146 780,144 828,118 Z" />
        <path d="M788,154 C824,208 820,270 784,312 C758,266 760,206 788,154 Z" />
        <path d="M732,196 C672,174 610,184 562,222 C614,238 678,230 732,196 Z" />
        <path d="M694,232 C724,288 712,350 670,390 C648,342 658,282 694,232 Z" />
        <path d="M642,268 C584,254 524,270 478,308 C532,318 592,306 642,268 Z" />
        <path d="M598,306 C618,360 598,418 552,450 C538,402 556,348 598,306 Z" />
        <path d="M554,340 C504,334 452,354 414,392 C464,396 516,378 554,340 Z" />
        <path d="M735,98 C698,54 646,34 600,46 C634,78 684,98 735,98 Z" />
        <path d="M664,114 C622,82 568,74 522,94 C562,118 616,126 664,114 Z" />
        <path d="M604,132 C568,168 522,188 474,186 C508,154 556,134 604,132 Z" />
        <path d="M982,12 C942,-28 886,-42 842,-22 C882,10 936,24 982,12 Z" />
        <path d="M962,92 C1006,144 1018,210 990,262 C956,214 946,148 962,92 Z" />
      </g>
    </svg>
  );
}

function LeavesMid({ fill }: { fill: string }) {
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMaxYMid slice" className="size-full">
      <g fill={fill}>
        <path d="M1030,238 C905,302 778,396 648,512 C606,550 564,588 518,626 L527,635 C574,598 616,560 658,522 C786,408 912,314 1038,250 Z" />
        <path d="M895,318 C808,324 720,352 638,404 L644,413 C724,364 810,336 896,330 Z" />
        <path d="M960,282 C906,252 844,254 796,286 C846,306 908,306 960,282 Z" />
        <path d="M926,318 C966,374 966,442 928,492 C898,442 898,374 926,318 Z" />
        <path d="M852,366 C794,344 730,354 680,394 C734,412 798,402 852,366 Z" />
        <path d="M812,404 C846,464 836,534 790,580 C764,528 774,458 812,404 Z" />
        <path d="M744,454 C684,438 620,454 572,498 C628,510 692,494 744,454 Z" />
        <path d="M700,494 C724,554 706,620 658,660 C638,608 656,542 700,494 Z" />
        <path d="M636,542 C578,534 520,556 478,600 C532,604 590,584 636,542 Z" />
        <path d="M582,586 C598,638 576,690 532,718 C520,672 542,620 582,586 Z" />
        <path d="M978,430 C924,414 866,430 822,472 C874,484 932,468 978,430 Z" />
        <path d="M944,504 C886,496 828,518 784,564 C840,570 898,548 944,504 Z" />
        <path d="M904,580 C848,578 792,606 752,654 C808,654 864,628 904,580 Z" />
      </g>
    </svg>
  );
}

function LeavesFar({ fill }: { fill: string }) {
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" className="size-full">
      <g fill={fill}>
        <path d="M980,-30 C890,34 812,118 756,214 C824,186 902,130 976,58 Z" />
        <path d="M840,22 C768,54 706,110 662,182 C724,162 790,114 840,22 Z" />
        <path d="M1020,148 C930,206 854,284 796,374 C868,348 946,294 1020,220 Z" />
        <path d="M970,356 C890,412 820,484 766,568 C836,542 908,490 970,420 Z" />
        <path d="M-24,520 C24,536 68,572 92,620 C42,616 -4,582 -24,520 Z" opacity="0.55" />
        <path d="M-18,618 C36,626 84,654 114,696 C62,700 12,672 -18,618 Z" opacity="0.45" />
      </g>
    </svg>
  );
}

function isDarkScope(el: HTMLElement): boolean {
  if (el.closest(".dark")) return true;
  if (el.closest(".light")) return false;
  return document.documentElement.classList.contains("dark");
}

/** Window Blinds drawn with CSS and SVG only. Use through `<WindowBlinds renderer="css" />`. */
export function WindowBlindsCss({
  time = "auto",
  leaves = true,
  slats = 12,
  openness = 0.58,
  softness = 0.55,
  wind = 0.5,
  edge = "none",
  speed = 1,
  intensity = 1,
  mask = "none",
  focus = "none",
  paused = false,
  seed = 19,
  children,
  className,
  style,
}: WindowBlindsCssProps) {
  const root = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { live, reduced } = useLive(root, paused);
  const [autoDark, setAutoDark] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || time !== "auto") return;
    const sync = () => setAutoDark(isDarkScope(el));
    sync();
    return watchTheme(sync);
  }, [time]);

  const lit: Lit = time === "auto" ? (autoDark ? "night" : "day") : time;

  // A day ↔ night change plays a warm sunset (or dawn) pass in between. Derived during render, so the first paint never sweeps.
  const [sweep, setSweep] = useState<{ prev: Lit; dir: "dusk" | "dawn" | null; key: number }>({ prev: lit, dir: null, key: 0 });
  if (sweep.prev !== lit) {
    const dir = sweep.prev === "day" && lit === "night" ? "dusk" : sweep.prev === "night" && lit === "day" ? "dawn" : null;
    setSweep({ prev: lit, dir, key: dir ? sweep.key + 1 : sweep.key });
  }

  const slatCount = Math.round(clamp(slats, 6, 20));
  const open = clamp(openness, 0.15, 0.9);
  const soft = clamp(softness, 0, 1);
  const windVal = clamp(wind, 0, 1);
  const sp = Math.max(0.15, speedScale(speed));
  const strength = clamp(intensityScale(intensity), 0.15, 1.35);
  const moving = speedScale(speed) > 0 && windVal > 0 && leaves;
  const sweeping = !reduced && sweep.dir !== null && lit !== "sunset";
  const sweepClass = sweep.dir === "dusk" ? "su-wbc-dusk" : "su-wbc-dawn";
  const leaf = LEAF[lit];
  const grainId = `su-wbc-grain-${uid}`;
  const deckleId = `su-wbc-deckle-${uid}`;

  const vars = {
    "--su-wbc-wind": String(windVal),
    "--su-wbc-a": `${(13 / sp).toFixed(2)}s`,
    "--su-wbc-b": `${(17 / sp).toFixed(2)}s`,
    "--su-wbc-c": `${(23 / sp).toFixed(2)}s`,
    ...(edge === "organic" ? { clipPath: `url(#${deckleId})` } : null),
  } as CSSProperties;

  const leafLayer = (Shape: typeof LeavesNear, blur: number, alpha: number, sway: string) => (
    <div className="absolute inset-0" style={{ filter: `blur(${blur.toFixed(2)}px)`, opacity: leaf.alpha * alpha }}>
      <div className={cn(sway, "absolute inset-0", !moving && "[animation:none]")}>
        <Shape fill={leaf.fill} />
      </div>
    </div>
  );

  const layer = (
    <div className="absolute inset-0" style={vars}>
      <svg aria-hidden="true" className="pointer-events-none absolute size-0 overflow-hidden">
        <defs>
          <filter id={grainId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          {edge === "organic" && (
            <clipPath id={deckleId} clipPathUnits="objectBoundingBox">
              <polygon points={decklePolygon(seed)} />
            </clipPath>
          )}
        </defs>
      </svg>

      {(["day", "sunset", "night"] as const).map((m) => (
        <div key={m} className="su-wbc-fade absolute inset-0" style={{ background: MOODS[m].wall, opacity: lit === m ? 1 : 0 }} />
      ))}
      {sweeping && <div key={`wall-${sweep.key}`} className={cn(sweepClass, "absolute inset-0")} style={{ background: MOODS.sunset.wall }} />}
      <div className="su-wbc-fade absolute inset-0" style={{ background: MOODS[lit].glow, opacity: Math.min(1, 0.85 * strength) }} />

      <div className="absolute inset-0" style={{ maskImage: BLINDS_MASK, WebkitMaskImage: BLINDS_MASK }}>
        <div className="su-wbc-rig absolute top-[-22%] right-[-16%] h-[150%] w-[96%] origin-[94%_8%]" style={{ transform: RIG[lit] }}>
          <div className="absolute inset-0" style={{ filter: `blur(${(1.4 + soft * 4.2).toFixed(2)}px)` }}>
            <div className="su-wbc-fade absolute inset-0 mix-blend-multiply" style={{ backgroundImage: slatGradient(slatCount, open, "day"), opacity: lit === "day" ? Math.min(1, 0.92 * strength) : 0 }}>
              <div className="absolute inset-y-0 left-[44%] w-[1.8%] bg-[rgb(82_64_42/0.11)]" />
              <div className="absolute inset-y-0 left-[76%] w-[0.9%] bg-[rgb(82_64_42/0.08)]" />
              <div className="absolute inset-x-0 top-[44%] h-[1.6%] bg-[rgb(82_64_42/0.09)]" />
            </div>
            <div className="su-wbc-fade absolute inset-0 mix-blend-screen" style={{ backgroundImage: slatGradient(slatCount, open, "sunset"), opacity: lit === "sunset" ? Math.min(1, 0.96 * strength) : 0 }}>
              <div className="absolute inset-y-0 left-[44%] w-[1.8%] bg-[rgb(48_28_16/0.22)]" />
            </div>
            {sweeping && <div key={`slits-${sweep.key}`} className={cn(sweepClass, "absolute inset-0 mix-blend-screen")} style={{ backgroundImage: slatGradient(slatCount, open, "sunset") }} />}
            <div className="su-wbc-fade absolute inset-0 mix-blend-screen" style={{ backgroundImage: slatGradient(slatCount, open, "night"), opacity: lit === "night" ? Math.min(1, 0.92 * strength) : 0 }}>
              <div className="absolute inset-y-0 left-[44%] w-[1.8%] bg-[rgb(6_12_22/0.28)]" />
            </div>
          </div>
        </div>
      </div>

      {leaves && (
        <div className={cn("su-wbc-fade absolute inset-0", lit === "day" && "mix-blend-multiply")} style={{ opacity: Math.min(1, strength) }}>
          {leafLayer(LeavesFar, 5.5 + soft * 7, 0.65, "su-wbc-c")}
          {leafLayer(LeavesMid, 3.4 + soft * 5.6, 0.86, "su-wbc-b")}
          {leafLayer(LeavesNear, 2.2 + soft * 4.6, 1, "su-wbc-a")}
        </div>
      )}

      <div
        className={cn("absolute inset-0", lit === "day" ? "mix-blend-multiply" : "mix-blend-soft-light")}
        style={{ filter: `url(#${grainId})`, opacity: lit === "day" ? 0.032 : lit === "sunset" ? 0.042 : 0.036 }}
      />
    </div>
  );

  return (
    <BackgroundFrame ref={root} name="window-blinds-css" live={live} mask={mask} focus={focus} css={CSS} className={className} style={style} layer={layer}>
      {children}
    </BackgroundFrame>
  );
}
