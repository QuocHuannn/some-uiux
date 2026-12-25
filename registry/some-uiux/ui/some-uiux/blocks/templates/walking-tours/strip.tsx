"use client";
/** @registry part-of="template-walking-tours" */
/**
 * One day as a strip of road, read from the bottom up. The ground takes its colour from the height, what stands at each
 * stop is drawn beside the road, and the hours sit on the road where these legs would be. What lies past sunset is dark;
 * what lies past the longest day somebody wants is a broken line. Everything comes from the day's stops.
 */
import { useId, useMemo } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { StopKind, WalkDay } from "./walking-tours-data";
import { kmAt, lasts, lengthOf, minutes } from "./walking-tours-utils";

/* A steady wobble in place of chance: the same day always bends the same way. */
const wave = (km: number, seed: number) => Math.sin(km * 0.82 + seed * 2.1) * 0.62 + Math.sin(km * 1.93 + seed * 4.7) * 0.38;
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const INK = "var(--ink)";
const line = { fill: "none", stroke: INK, strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const solid = { stroke: INK, strokeWidth: 1.4, strokeLinejoin: "round" } as const;

const House = ({ x = 0, y = 0, w = 15, lit = true }: { x?: number; y?: number; w?: number; lit?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-w / 2} 0V-8H${w / 2}V0Z`} fill="var(--wall)" {...solid} />
    <path d={`M${-w / 2 - 1.6} -8L${-w / 2 + 2.5} -15H${w / 2 - 2.5}L${w / 2 + 1.6} -8Z`} fill="var(--roof)" {...solid} />
    <path d={`M${w / 4} -15V-18.5`} {...line} strokeWidth="2.6" />
    {lit && <path d={`M${-w / 2 + 3} -5.4h3M${w / 2 - 6} -5.4h3`} stroke="var(--window)" strokeWidth="3" />}
  </g>
);
const Pine = ({ x = 0, y = 0, k = 1 }: { x?: number; y?: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 0V-17" {...line} strokeWidth="1.8" />
    <path d="M-7 -12C-8 -17 -4 -18 -3.5 -20C-3 -24 3 -24.5 4 -20.5C7 -20 8 -15 6 -12C2 -10.5 -3 -10.5 -7 -12Z" fill="var(--pine)" {...solid} />
  </g>
);
const Tree = ({ x = 0, y = 0, k = 1 }: { x?: number; y?: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 0V-6" {...line} />
    <circle cy="-9.5" r="5.4" fill="var(--tree)" {...solid} />
  </g>
);
const Hill = ({ x = 0, y = 0, k = 1 }: { x?: number; y?: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M-17 0C-12 -4 -8 -16 -2 -18C5 -20 9 -8 18 0Z" fill="var(--hill)" {...solid} strokeWidth={1.4 / k} />
    <path d="M3 -14L6.5 -6M6 -11L10 -4M-1 -13L1 -5" {...line} strokeWidth={1.1 / k} opacity=".7" />
  </g>
);
const Dune = ({ x = 0, y = 0, k = 1 }: { x?: number; y?: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} {...line}>
    <path d="M-12 0C-7 -6 0 -6 4 0M0 -3C5 -8 11 -6 14 0" />
    <path d="M-3 -5l-2 -5M-1 -5l1 -6M1 -4l3 -5" strokeWidth="1.1" />
  </g>
);

function Landmark({ kind }: { kind: StopKind }) {
  switch (kind) {
    case "village":
      return (
        <>
          <House x={-9} y={-5} w={13} />
          <House x={10} y={-3} w={14} />
          <path d="M-1 1V-14L2.5 -22L6 -14V1Z" fill="var(--wall)" {...solid} />
          <House x={-3} y={4} w={16} />
        </>
      );
    case "inn":
      return (
        <>
          <House w={24} y={2} />
          <path d="M16 3V-14H23" {...line} />
          <path d="M18.5 -12.5h6v6h-6z" fill="var(--road)" {...solid} />
        </>
      );
    case "farm":
      return (
        <>
          <House x={-4} w={16} />
          <path d="M7 1V-7Q11.5 -14 16 -7V1Z" fill="var(--roof)" {...solid} />
        </>
      );
    case "chapel":
      return (
        <>
          <path d="M-9 2V-9L0 -18L9 -9V2Z" fill="var(--wall)" {...solid} />
          <path d="M-2.5 2V-4Q0 -7.5 2.5 -4V2" fill="var(--roof)" {...solid} />
          <path d="M-5.5 -7v2.5M5.5 -7v2.5" stroke="var(--window)" strokeWidth="2.4" />
        </>
      );
    case "mill":
      return (
        <>
          <House x={-3} w={17} />
          <circle cx="10" cy="-4" r="7" fill="var(--wall)" {...solid} />
          <path d="M10 -11V3M3 -4H17M5 -9L15 1M15 -9L5 1" {...line} strokeWidth="1.1" />
        </>
      );
    case "pines":
      return (
        <>
          <Pine x={-9} y={0} k={0.9} />
          <Pine x={9} y={-1} k={0.95} />
          <Pine x={0} y={4} k={1.1} />
        </>
      );
    case "wood":
      return (
        <>
          <Tree x={-10} y={-5} />
          <Tree x={1} y={-8} />
          <Tree x={11} y={-4} />
          <Tree x={-5} y={3} k={1.1} />
          <Tree x={7} y={4} k={1.1} />
        </>
      );
    case "lake":
      return (
        <>
          <path d="M-19 -3C-20 -11 -8 -14 1 -12C10 -15 21 -9 19 -2C18 5 8 5 1 4C-8 7 -18 4 -19 -3Z" fill="var(--water)" {...solid} />
          <path d="M-10 -5h7M2 -8h8M-3 0h9" stroke="var(--water-line)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
    case "gap":
      return (
        <>
          <Hill x={-11} y={2} k={0.95} />
          <Hill x={12} y={3} k={1.05} />
        </>
      );
    case "top":
      return (
        <>
          <Hill y={3} k={1.5} />
          <path d="M-7 -23.5h8M-6 -26.5h6M-4.5 -29.5h3" {...line} strokeWidth="2.2" />
        </>
      );
    case "light":
      return (
        <>
          <path d="M-5 3L-3 -20H3L5 3Z" fill="var(--wall)" {...solid} />
          <path d="M-4.3 -5h8.6M-3.8 -12h7.5" stroke="var(--road)" strokeWidth="3.5" />
          <path d="M-3.5 -20V-26H3.5V-20Z" fill="var(--window)" {...solid} />
          <path d="M-5 -26L0 -30L5 -26Z" fill="var(--roof)" {...solid} />
        </>
      );
    case "beach":
      return (
        <>
          <Dune x={-3} y={2} />
          <path d="M10 2V-14M1 -11Q10 -21 19 -11Z" fill="var(--road)" {...solid} />
        </>
      );
    default:
      return null;
  }
}

export interface StripProps {
  day: WalkDay;
  /** Which strip it is; it sets the bends. */
  seed: number;
  width: number;
  height: number;
  /** Where each stop stands, in px from the top. Default: to scale over the height. */
  ys?: readonly number[];
  /** Minutes for 10 flat km. */
  ten: number;
  /** Minutes after midnight. */
  setOff: number;
  /** Minutes after midnight; null leaves the whole strip in daylight. */
  sunset: number | null;
  /** The longest day wanted, in minutes after setting off. */
  limit: number;
  shore?: "left" | "right";
  className?: string;
}

/** Room above the last stop and under the first. */
export const PAD = { top: 44, bottom: 24 };

export function Strip({ day, seed, width: W, height: H, ys, ten, setOff, sunset, limit, shore, className }: StripProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const length = lengthOf(day);
  const { yAt, xAt } = useMemo(() => {
    const at = ys?.length === day.stops.length ? ys : day.stops.map((s) => H - PAD.bottom - (s.km / (length || 1)) * (H - PAD.top - PAD.bottom));
    const middle = W / 2 + (shore === "left" ? W * 0.1 : shore === "right" ? -W * 0.1 : 0);
    return {
      xAt: (km: number) => middle + wave(km, seed) * W * (shore ? 0.07 : 0.11),
      yAt: (km: number) => {
        for (let i = 1; i < day.stops.length; i++) {
          const a = day.stops[i - 1]!;
          const b = day.stops[i]!;
          if (km <= b.km) return at[i - 1]! + ((at[i]! - at[i - 1]!) * (km - a.km)) / (b.km - a.km || 1);
        }
        return at.at(-1)!;
      },
    };
  }, [H, W, day, length, seed, shore, ys]);

  const still = useMemo(() => {
    const road = (from: number, to: number) => {
      const n = Math.max(2, Math.ceil((to - from) / 0.25));
      return Array.from({ length: n + 1 }, (_, i) => {
        const km = from + ((to - from) * i) / n;
        return `${i ? "L" : "M"}${xAt(km).toFixed(1)} ${yAt(km).toFixed(1)}`;
      }).join("");
    };
    const eleAt = (km: number) => {
      for (let i = 1; i < day.stops.length; i++) {
        const a = day.stops[i - 1]!;
        const b = day.stops[i]!;
        if (km <= b.km) return a.ele + ((b.ele - a.ele) * (km - a.km)) / (b.km - a.km || 1);
      }
      return day.stops.at(-1)?.ele ?? 0;
    };
    const kindNear = (km: number) => day.stops.reduce((best, s) => (Math.abs(s.km - km) < Math.abs(best.km - km) ? s : best)).kind;
    // The country between the stops: hedgerow trees low down, hills high up, dunes behind a beach. Kept clear of the road and the stops.
    const country: { x: number; y: number; k: number; what: "tree" | "pine" | "hill" | "dune" }[] = [];
    const tall = Math.max(...day.stops.map((s) => s.ele)) > 150;
    for (let y = PAD.top + 6; y < H - 14; y += 30) {
      for (const side of [-1, 1]) {
        const n = noise(y * 3.1 + side * 17 + seed * 101);
        if (n < 0.24) continue;
        const km = length * (1 - (y - PAD.top) / (H - PAD.top - PAD.bottom));
        const near = day.stops.some((s, i) => Math.abs(yAt(s.km) - y) < 34 && sideOf(i, seed, shore, day.stops.length) === side);
        const wet = day.stops.some((s) => (s.kind === "ford" || s.kind === "bridge") && Math.abs(yAt(s.km) - y) < 24);
        if (near || wet || (shore === "left" && side < 0) || (shore === "right" && side > 0)) continue;
        const ele = eleAt(Math.max(0, km));
        const x = xAt(Math.max(0, km)) + side * (W * 0.24 + n * W * 0.12);
        if (x < 10 || x > W - 10) continue;
        const what = ele > 330 ? "hill" : ele > 220 ? (n > 0.62 ? "hill" : "tree") : kindNear(km) === "wood" && n > 0.6 ? "pine" : tall || n > 0.6 ? "tree" : "dune";
        country.push({ x, y, k: what === "hill" ? 0.5 + n * 0.45 : 0.7 + n * 0.3, what });
      }
    }
    return { road, eleAt, country };
  }, [H, W, day, length, seed, shore, xAt, yAt]);

  const total = lasts(day, ten);
  const limitKm = total > limit ? kmAt(day, ten, limit) : null;
  const darkKm = sunset !== null && setOff + total > sunset ? kmAt(day, ten, sunset - setOff) : null;
  const hours = [];
  // Every full hour on the road between the two doors, and only while it is far enough from both.
  for (let h = Math.ceil((setOff + 1) / 60); h * 60 < setOff + total; h++) {
    const since = h * 60 - setOff;
    if (since < 25 || total - since < 14) continue;
    hours.push({ h: h % 24, km: kmAt(day, ten, since) });
  }
  // An hour spent at lunch leaves two marks on one spot: the later one stands clear of the earlier, further up.
  let before = Infinity;
  const marks = hours.map(({ h, km }) => {
    before = Math.min(yAt(km), before - 20);
    return { h, x: xAt(km), y: before };
  });
  const low = "var(--ground-low)";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" className={cn("block max-w-none", className)}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
          {[...day.stops].reverse().map((s) => (
            <stop key={s.km} offset={yAt(s.km) / H} stopColor={s.ele > 420 ? "var(--ground-high)" : s.ele > 280 ? "var(--ground-mid)" : low} />
          ))}
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={`M0 0H${W}V${H}H0Z`} />
        </clipPath>
        <clipPath id={`${id}n`}>
          <path d={`M0 0H${W}V${darkKm === null ? 0 : yAt(darkKm)}H0Z`} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <path d={`M0 0H${W}V${H}H0Z`} fill={`url(#${id}g)`} />
        {shore && (
          <g transform={shore === "right" ? `translate(${W} 0) scale(-1 1)` : undefined}>
            <path d={`M0 0H${W * 0.25}${Array.from({ length: Math.ceil(H / 20) }, (_, i) => `L${(W * (0.23 + 0.05 * wave(i * 0.8, seed + 3))).toFixed(1)} ${i * 20 + 20}`).join("")}V${H}H0Z`} fill="var(--water)" stroke="var(--sand)" strokeWidth="9" />
            {Array.from({ length: Math.floor(H / 46) }, (_, i) => (
              <path key={i} d={`M${W * (0.03 + 0.05 * noise(i + seed))} ${i * 46 + 24}q4 -5 8 0t8 0`} fill="none" stroke="var(--water-line)" strokeWidth="1.5" strokeLinecap="round" />
            ))}
          </g>
        )}
        {day.stops.map((s) =>
          s.kind === "ford" || s.kind === "bridge" ? (
            <g key={s.km} transform={`translate(0 ${yAt(s.km)})`}>
              <path d={`M-4 8C${W * 0.25} -12 ${W * 0.35} 12 ${xAt(s.km)} 0S${W * 0.8} -10 ${W + 4} 5`} fill="none" stroke={INK} strokeWidth="11" />
              <path d={`M-4 8C${W * 0.25} -12 ${W * 0.35} 12 ${xAt(s.km)} 0S${W * 0.8} -10 ${W + 4} 5`} fill="none" stroke="var(--water)" strokeWidth="8.4" />
            </g>
          ) : null,
        )}
        {still.country.map((c) => (c.what === "hill" ? <Hill key={`${c.x}${c.y}`} {...c} /> : c.what === "tree" ? <Tree key={`${c.x}${c.y}`} {...c} /> : c.what === "pine" ? <Pine key={`${c.x}${c.y}`} {...c} /> : <Dune key={`${c.x}${c.y}`} {...c} />))}

        <path d={still.road(0, length)} fill="none" stroke={INK} strokeWidth="9.5" strokeLinejoin="round" strokeLinecap="round" />
        <path d={still.road(0, limitKm ?? length)} fill="none" stroke="var(--road)" strokeWidth="6.4" strokeLinejoin="round" strokeLinecap="round" />
        {limitKm !== null && <path d={still.road(limitKm, length)} fill="none" stroke="var(--sheet)" strokeWidth="6.4" strokeDasharray="6 5" strokeLinejoin="round" />}

        {day.stops.map((s, i) => {
          if (s.kind === "ford") return null;
          const y = yAt(s.km);
          if (s.kind === "bridge")
            return <path key={s.km} d={`M${xAt(s.km) - 8.5} ${y + 8}q2.5 -8 0 -16M${xAt(s.km) + 8.5} ${y + 8}q-2.5 -8 0 -16`} {...line} strokeWidth="2.4" />;
          const side = sideOf(i, seed, shore, day.stops.length);
          const x = Math.min(W - 27, Math.max(24, xAt(s.km) + side * 32));
          return (
            <g key={s.km} transform={`translate(${x} ${y + 5})`}>
              <Landmark kind={s.kind} />
            </g>
          );
        })}
        {[0, length].map((km) => (
          <circle key={km} cx={xAt(km)} cy={yAt(km)} r="6" fill="var(--sheet)" stroke={INK} strokeWidth="2" />
        ))}

        {darkKm !== null && (
          <g>
            <path d={`M0 0H${W}V${yAt(darkKm)}H0Z`} fill="var(--dusk)" opacity=".8" />
            <g clipPath={`url(#${id}n)`}>
              <path d={still.road(darkKm, length)} fill="none" stroke="var(--road)" strokeWidth="2.4" strokeDasharray="1 6" strokeLinecap="round" />
              {Array.from({ length: 9 }, (_, i) => (
                <circle key={i} cx={8 + noise(i * 7 + seed) * (W - 16)} cy={6 + noise(i * 13 + seed) * Math.max(8, yAt(darkKm) - 12)} r={0.8 + noise(i) * 0.8} fill="#fff" />
              ))}
            </g>
            <path d={`M0 ${yAt(darkKm)}H${W}`} stroke="var(--window)" strokeWidth="2" />
          </g>
        )}
        {/* North, as the strip lies: the road always goes up the sheet, so the compass turns. */}
        <g transform={`translate(${shore === "left" ? W - 17 : 17} 18) rotate(${-day.bearing})`}>
          <path d="M0 -11L4.2 0H-4.2Z" fill="var(--road)" {...solid} strokeWidth="1.2" />
          <path d="M0 11L4.2 0H-4.2Z" fill="var(--sheet)" {...solid} strokeWidth="1.2" />
        </g>
        {marks.map(({ h, x, y }) => (
          <g key={h} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle r="10" fill="var(--sheet)" stroke={INK} strokeWidth="1.6" />
            <text y="4.1" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={INK} style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.04em" }}>
              {h}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Which side of the road a stop's drawing stands on: inland beside the sea, otherwise turn about. */
function sideOf(i: number, seed: number, shore: "left" | "right" | undefined, stops: number): -1 | 1 {
  if (shore) return shore === "left" ? 1 : -1;
  if (i === stops - 1) return 1;
  return (i + seed) % 2 ? 1 : -1;
}

/** The kilometres at which a strip changes, for a sentence beside it. */
export function stripFacts(day: WalkDay, ten: number, setOff: string, sunset: number | null, limit: number) {
  const total = lasts(day, ten);
  const arrive = minutes(setOff) + total;
  return { total, arrive, over: Math.max(0, Math.round(total) - limit), late: sunset === null ? 0 : Math.max(0, Math.round(arrive - sunset)) };
}
