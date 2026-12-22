/** @registry part-of="template-learning-app" */
/**
 * The learner's morning as a score: a lane per bird, in the order they start to sing, from an hour before sunrise. Lanes
 * of birds that are learnt are inked and sound when it is played; the others are only pencilled in.
 */
import type { CSSProperties } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { BirdFigure } from "./bird";
import type { Bird, Course, CourseWords } from "./course-data";
import { lengthOf, songOf, type Part } from "./singer";
import { pathOf, rangeOf } from "./sonogram";

/** The hour that is drawn, in minutes from sunrise, and how many seconds it takes to play. */
const FROM = -66;
const TO = 10;
export const SCORE_SECONDS = 34;
const secondOf = (minute: number) => ((minute - FROM) / (TO - FROM)) * SCORE_SECONDS;

/** When a bird sings in the performance: from its own start to the end, with a breath between songs. */
function entries(b: Bird, index: number): number[] {
  const song = lengthOf(songOf(b));
  const out: number[] = [];
  for (let t = secondOf(b.starts); t + song <= SCORE_SECONDS; t += song + 1 + (index % 3) * 0.45) out.push(t);
  return out;
}

export const inOrder = (c: Course) => [...c.birds].sort((a, b) => a.starts - b.starts);

/** Everyone who is known, singing together. */
export function performance(c: Course, known: readonly string[]): Part[] {
  const birds = inOrder(c);
  return birds.flatMap((b, i) => (known.includes(b.id) ? entries(b, i).map((at) => ({ strokes: songOf(b), at, gain: 0.26, pan: ((i * 5) % 9) / 5 - 0.8 })) : []));
}

/** A colour that follows the page's own scheme. */
export const inkOf = (b: Bird) => `light-dark(${b.ink[0]}, ${b.ink[1]})`;

export interface ScoreProps {
  course: Course;
  words: CourseWords;
  known: readonly string[];
  /** Birds of this morning's lesson. */
  today?: readonly string[];
  /** Birds that have just been learnt: their lanes draw themselves in. */
  joined?: readonly string[];
  playing: boolean;
  onOpen?: (bird: string) => void;
  className?: string;
}

export function Score({ course: c, words: w, known, today = [], joined = [], playing, onOpen, className }: ScoreProps) {
  const birds = inOrder(c);
  const [h = 5, m = 30] = c.sunrise.split(":").map(Number);
  const clock = (minute: number) => {
    const t = h * 60 + m + minute;
    return `${String(Math.floor((t + 1440) / 60) % 24).padStart(2, "0")}:${String((t + 1440) % 60).padStart(2, "0")}`;
  };
  // Quarter hours on the clock, not from sunrise: people set alarms by them.
  const quarters = Array.from({ length: 8 }, (_, i) => Math.ceil((h * 60 + m + FROM) / 15) * 15 + i * 15 - h * 60 - m).filter((x) => x < TO - 4 && Math.abs(x) > 5);
  const left = (minute: number) => `${((minute - FROM) / (TO - FROM)) * 100}%`;
  // On a phone the song runs under the name, so the hour keeps the width it needs to be read.
  const grid = "grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-2 @min-[44rem]/dawn:grid-cols-[3.5rem_8.5rem_minmax(0,1fr)] @min-[44rem]/dawn:gap-x-3";
  const hour = "col-start-2 @min-[44rem]/dawn:col-start-3";

  return (
    <div className={cn("relative", className)} style={{ "--song": `${SCORE_SECONDS}s` } as CSSProperties}>
      {/* Sunrise, the clock and the playhead share the lanes' column. */}
      <div aria-hidden="true" className={cn(grid, "pointer-events-none absolute inset-0 items-stretch")}>
        <div className={cn("relative", hour)}>
          <span className="absolute top-0 bottom-7 border-l-2 border-(--sun)" style={{ left: left(0) }} />
          {playing && (
            <span className="absolute inset-x-0 top-0 bottom-7 overflow-x-clip">
              <span className="su-dawn-head block size-full border-l-2 border-foreground" />
            </span>
          )}
        </div>
      </div>
      <ul className="relative">
        {birds.map((b, i) => {
          const is = known.includes(b.id) ? "known" : today.includes(b.id) ? "today" : "later";
          const lesson = c.lessons.findIndex((l) => l.birds.includes(b.id)) + 1;
          const strokes = entries(b, i).flatMap((at) => songOf(b).map((s) => ({ ...s, t: s.t + at })));
          const row = (
            <>
              <BirdFigure look={b.look} unknown={is === "later"} singing={playing && is === "known"} className={cn("row-span-2 h-7 w-auto justify-self-center @min-[44rem]/dawn:row-span-1 @min-[44rem]/dawn:h-9", is === "later" && "text-(--pencil)")} />
              <span className="flex min-w-0 items-baseline gap-2 self-end text-start leading-tight @min-[44rem]/dawn:block @min-[44rem]/dawn:self-center">
                <span className={cn("block truncate text-[13px] @min-[44rem]/dawn:text-[15px]", is === "later" ? "text-muted-foreground" : "font-semibold")}>{b.name}</span>
                {is !== "known" && <span className={cn("block flex-none text-[12px]", is === "today" ? "font-semibold text-(--robin-text)" : "text-muted-foreground")}>{is === "today" ? w.joinsToday : w.locked(lesson)}</span>}
              </span>
              <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" className={cn("col-start-2 h-5 w-full self-start overflow-visible @min-[44rem]/dawn:col-start-3 @min-[44rem]/dawn:h-7 @min-[44rem]/dawn:self-center", joined.includes(b.id) && "su-dawn-join")} style={{ color: is === "known" ? inkOf(b) : "var(--pencil)" }}>
                <path d={pathOf(strokes, SCORE_SECONDS, 1000, rangeOf(songOf(b)))} fill="none" stroke="currentColor" className={is === "known" ? "[stroke-width:1.5px] @min-[44rem]/dawn:[stroke-width:2.6px]" : "[stroke-width:1.1px] @min-[44rem]/dawn:[stroke-width:1.6px]"} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </>
          );
          const cls = cn(grid, "h-(--lane,3.4rem) w-full gap-y-1.5 border-t border-border @min-[44rem]/dawn:h-(--lane,2.9rem)");
          return (
            <li key={b.id}>
              {onOpen && is !== "later" ? (
                <button type="button" onClick={() => onOpen(b.id)} className={cn(cls, "cursor-pointer transition-colors duration-(--su-dur-fast) hover:bg-(--hover)", focusRing, "focus-visible:-outline-offset-2")}>
                  {row}
                </button>
              ) : (
                <div className={cls}>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className={cn(grid, "border-t border-border")}>
        <div className={cn(hour, "relative h-7 text-[12.5px] text-muted-foreground tabular-nums")}>
          {quarters.map((q, i) => (
            <span key={q} className={cn("absolute top-1.5 -translate-x-1/2", i !== 0 && "hidden @min-[44rem]/dawn:block")} style={{ left: left(q) }}>
              {clock(q)}
            </span>
          ))}
          <span className="absolute top-1.5 right-0 font-semibold whitespace-nowrap text-foreground @min-[44rem]/dawn:right-auto @min-[44rem]/dawn:left-(--at) @min-[44rem]/dawn:-translate-x-1/2" style={{ "--at": left(0) } as CSSProperties}>
            {w.sunrise} {c.sunrise}
          </span>
        </div>
      </div>
    </div>
  );
}
