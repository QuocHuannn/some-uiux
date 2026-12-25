"use client";

import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ContextStripPill, DotMatrixBudgetPill, HealthRingPill, QuotaTrackPill, RegionMatrixPill, RunTimerPill, ThroughputWavePill } from "./live-activity-pills";

export type LiveActivityWallVariant = "ambient" | "dark" | "light";

export interface LiveActivityWallProps {
  /** Backdrop: luminous indigo-violet glow, deep obsidian, or a light studio backdrop. Default "ambient". */
  variant?: LiveActivityWallVariant;
  /** Freezes every column in place. */
  paused?: boolean;
  /** Pauses every column while a pointer is over the wall. Focus inside always pauses. Default true. */
  pauseOnHover?: boolean;
  /** Loop duration in seconds of the first column; the others run a little slower and faster for parallax. Default 34. */
  speed?: number;
  /** Stage height (px or any CSS length). Default 560. */
  height?: number | string;
  /** The balanced static grid instead of the scrolling wall. On automatically with prefers-reduced-motion. */
  still?: boolean;
  /** The pills of each column (up to three). Default: a showcase of every pill. */
  columns?: ReactNode[][];
  className?: string;
}

const BACKDROP: Record<LiveActivityWallVariant, { className: string; style: CSSProperties }> = {
  ambient: {
    className: "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]",
    style: { backgroundImage: "radial-gradient(120% 85% at 50% 42%, #8e88ff 0%, #6c60f3 48%, #5242e4 100%)" },
  },
  dark: {
    className: "bg-[#0b0b0e] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]",
    style: { backgroundImage: "radial-gradient(90% 60% at 50% 0%, rgba(255,255,255,0.06), transparent 70%)" },
  },
  light: {
    className: "bg-[#eceef3] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]",
    style: { backgroundImage: "radial-gradient(90% 70% at 50% 35%, #ffffff, transparent 75%)" },
  },
};

/** Each column's offset from `speed`, and its direction: outer columns go up, the centre one down. */
const TRACKS = [
  { offset: 0, dir: "up" },
  { offset: 4, dir: "down" },
  { offset: -2, dir: "up" },
] as const;

const FADE = "linear-gradient(180deg, transparent 0%, #000 11%, #000 89%, transparent 100%)";

function DefaultColumns(): ReactNode[][] {
  return [
    [
      <DotMatrixBudgetPill key="a1" />,
      <ThroughputWavePill key="a2" />,
      <RunTimerPill key="a3" />,
      <ContextStripPill key="a4" />,
      <RegionMatrixPill key="a5" />,
    ],
    [
      <HealthRingPill key="b1" />,
      <QuotaTrackPill key="b2" />,
      <RunTimerPill key="b3" initialSeconds={845} label="Eval Batch" />,
      <DotMatrixBudgetPill key="b4" percent={88.4} label="budget" palette="budget" />,
      <ThroughputWavePill key="b5" averageLatency={38} throughput={6800} p99={94} load={68} okRate={99.98} bars={[18, 22, 30, 40, 52, 64, 76, 86, 92, 88, 80, 90, 84, 74, 64, 54, 44, 36, 28, 22, 18, 14]} />,
    ],
    [
      <RegionMatrixPill
        key="c1"
        nowIndex={10}
        regions={[
          { code: "SFO", timeZone: "America/Los_Angeles", load: [72, 88, 95, 90, 70, 48, 26, 14, 10, 12, 18, 34, 58, 80, 92, 86] },
          { code: "FRA", timeZone: "Europe/Berlin", load: [20, 14, 12, 18, 36, 62, 84, 96, 100, 92, 78, 60, 40, 26, 18, 14] },
          { code: "SIN", timeZone: "Asia/Singapore", load: [64, 82, 94, 98, 86, 66, 40, 20, 12, 10, 16, 32, 60, 84, 95, 90] },
        ]}
      />,
      <ContextStripPill key="c2" window={200_000} label="Pipeline" segments={[{ label: "System", tokens: 16_000, color: "#5b9cf0" }, { label: "Retrieval", tokens: 52_000, color: "#ece08c" }, { label: "Memory", tokens: 46_000, color: "#efb52f" }, { label: "Output", tokens: 34_000, color: "#ee8e47" }]} />,
      <QuotaTrackPill key="c3" defaultValue={7500} unit="tokens/m" />,
      <HealthRingPill key="c4" category="Edge Mesh" status="Synced Mesh" latencyMs={32} rpsLabel="94 rps" />,
      <DotMatrixBudgetPill key="c5" percent={96.2} label="sla" />,
    ],
  ];
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(on: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
}

/** True while the user asks for reduced motion; false on the server and while hydrating. */
function useReducedMotion() {
  return useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_QUERY).matches, () => false);
}

/**
 * Three columns of pills scrolling in opposite directions: outer columns up, the centre one down. Pauses on hover,
 * on focus inside and when paused; the loop copies are hidden from assistive tech and Tab. Three columns from 840px
 * wide, two from 560px, one below; a still grid with reduced motion or `still`.
 */
export function LiveActivityWall({ variant = "ambient", paused = false, pauseOnHover = true, speed = 34, height = 560, still = false, columns, className }: LiveActivityWallProps) {
  const reduced = useReducedMotion();
  const isStill = still || reduced;
  const cols = (columns ?? DefaultColumns()).slice(0, 3);
  const backdrop = BACKDROP[variant];
  return (
    <div
      data-variant={variant}
      data-paused={paused || undefined}
      data-still={isStill || undefined}
      style={{ ...backdrop.style, height: isStill ? undefined : height }}
      className={cn("group/wall @container relative overflow-hidden rounded-[32px]", backdrop.className, className)}
    >
      {isStill ? (
        // Still: every pill once, interleaved row by row so the grid stays balanced at any column count.
        <div className="grid grid-cols-1 items-start gap-4 p-5 @min-[560px]:grid-cols-2 @min-[840px]:grid-cols-3">
          {Array.from({ length: Math.max(0, ...cols.map((c) => c.length)) }, (_, row) => cols.map((c) => c[row])).flat()}
        </div>
      ) : (
        <div style={{ maskImage: FADE, WebkitMaskImage: FADE }} className="grid h-full grid-cols-1 gap-4 px-5 @min-[560px]:grid-cols-2 @min-[840px]:grid-cols-3">
          {cols.map((items, c) => {
            const track = TRACKS[c]!;
            return (
              <div key={c} className={cn("min-h-0 min-w-0", c === 1 && "hidden @min-[560px]:block", c === 2 && "hidden @min-[840px]:block")}>
                <div
                  data-track={track.dir}
                  style={{ animationDuration: `${Math.max(4, speed + track.offset)}s` }}
                  className={cn(
                    "flex flex-col will-change-transform motion-reduce:animate-none",
                    track.dir === "up" ? "animate-[su-lap-up_34s_linear_infinite]" : "animate-[su-lap-down_38s_linear_infinite]",
                    paused && "[animation-play-state:paused]",
                    pauseOnHover && "group-hover/wall:[animation-play-state:paused]",
                    "group-focus-within/wall:[animation-play-state:paused]",
                  )}
                >
                  <div className="flex flex-col gap-4 pb-4">{items}</div>
                  <div aria-hidden="true" inert className="flex flex-col gap-4 pb-4">
                    {items}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
