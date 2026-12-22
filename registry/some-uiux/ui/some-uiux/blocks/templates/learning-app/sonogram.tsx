/** @registry part-of="template-learning-app" */
/** A song as a picture: time runs right, pitch runs up. Drawn from the same strokes that are sung. */
import type { CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Stroke } from "./course-data";
import { lengthOf } from "./singer";

/** Lowest and highest pitch in kHz, at least an octave apart, with some air around them. */
export function rangeOf(...songs: (readonly Stroke[])[]): [number, number] {
  const f = songs.flat().flatMap((s) => s.f);
  const lo = Math.log2(Math.min(...f));
  const hi = Math.log2(Math.max(...f));
  const pad = Math.max(0.16, (1 - (hi - lo)) / 2);
  return [2 ** (lo - pad), 2 ** (hi + pad)];
}

/** The strokes as one path in a box `width` by 100. */
export function pathOf(strokes: readonly Stroke[], seconds: number, width: number, [lo, hi]: [number, number], at = 0): string {
  const y = (f: number) => 100 - ((Math.log2(f) - Math.log2(lo)) / (Math.log2(hi) - Math.log2(lo))) * 100;
  return strokes
    .map((s) => `M${s.f.map((f, i) => `${(((at + s.t + (s.d * i) / Math.max(1, s.f.length - 1)) / seconds) * width).toFixed(1)} ${y(f).toFixed(1)}`).join("L")}`)
    .join("");
}

export interface SonogramProps {
  strokes: readonly Stroke[];
  /** Seconds the whole width stands for. Default the song's own length. */
  seconds?: number;
  range?: [number, number];
  /** A stretch to point out, with its name. */
  mark?: { from: number; to: number; label: string };
  /** Runs a playhead over it. `speed` below 1 is slower. */
  playing?: boolean;
  speed?: number;
  /** Hidden until it has been played: the picture appears behind the playhead. */
  hidden?: boolean;
  /** Thickness of the strokes in px. */
  weight?: number;
  label?: string;
  className?: string;
}

export function Sonogram({ strokes, seconds, range, mark, playing, speed = 1, hidden, weight = 5, label, className }: SonogramProps) {
  const length = seconds ?? lengthOf(strokes);
  const time = { "--song": `${length / speed}s` } as CSSProperties;
  return (
    <div className={cn("relative", className)} style={time} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className={cn("block size-full overflow-visible", hidden && !playing && "opacity-0", hidden && playing && "su-dawn-reveal")}>
        <path d={pathOf(strokes, length, 1000, range ?? rangeOf(strokes))} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {playing && (
        <span className="pointer-events-none absolute -inset-y-2 -right-0.5 left-0 overflow-x-clip">
          <span className="su-dawn-head block size-full border-l-2 border-foreground" />
        </span>
      )}
      {mark && (
        <span className="absolute top-full mt-2 border-t-2 border-foreground pt-1 text-[12.5px] leading-tight whitespace-nowrap text-foreground" style={mark.from > length * 0.6 ? { right: `${Math.max(0, 100 - (mark.to / length) * 100)}%`, minWidth: `${((mark.to - mark.from) / length) * 100}%`, textAlign: "end" } : { left: `${(mark.from / length) * 100}%`, minWidth: `${((mark.to - mark.from) / length) * 100}%` }}>
          {mark.label}
        </span>
      )}
    </div>
  );
}
