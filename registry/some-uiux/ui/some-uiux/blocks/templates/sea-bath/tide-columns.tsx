"use client";
/** @registry part-of="template-sea-bath" */
/* The fourteen days, and the day's sessions as columns of sea: how high the water stands in one is how many steps it covers. */
import { useEffect, useId, useMemo, useRef } from "react";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import type { Bath } from "./sea-bath-data";
import { dayText, steps, type Not, type Session } from "./sea-bath-utils";

export const RING = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring";
const CORNER = "rounded-[min(7px,calc(var(--radius,1rem)*99))]";

export interface DayStripProps {
  bath: Bath;
  /** Empty before the clock is known. */
  days: string[];
  value: string | null;
  onValueChange: (day: string) => void;
  /** Nothing can be booked on it. */
  gone: (day: string) => string | null;
}

export function DayStrip({ bath, days, value, onValueChange, gone }: DayStripProps) {
  const name = useId();
  const strip = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  // A day that was chosen elsewhere, the next one that suits, comes into the strip; the page stays where it is.
  useEffect(() => {
    const box = strip.current;
    const label = value && box?.querySelector<HTMLElement>(`[data-day="${value}"]`);
    if (!box || !label) return;
    const [b, l] = [box.getBoundingClientRect(), label.getBoundingClientRect()];
    const hidden = l.left < b.left || l.right > b.right;
    if (hidden) box.scrollBy({ left: l.left + l.width / 2 - b.left - b.width / 2, behavior: seen.current && !prefersReducedMotion() ? "smooth" : "instant" });
    seen.current = true;
  }, [value]);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Day</legend>
      <div ref={strip} className="-mx-5 flex snap-x scroll-px-5 gap-1.5 overflow-x-auto px-5 py-1.5 [scrollbar-width:none] @min-[44rem]/bath:mx-0 @min-[44rem]/bath:scroll-px-1 @min-[44rem]/bath:px-1 @min-[72rem]/bath:grid @min-[72rem]/bath:grid-cols-14 @min-[72rem]/bath:overflow-visible">
        {(days.length ? days : Array.from({ length: bath.ahead }, () => "")).map((day, i) => {
          const why = day && gone(day);
          return (
            <label key={day || i} data-day={day} className={cn("relative w-[3.85rem] flex-none snap-start @min-[72rem]/bath:w-auto", day && "cursor-pointer")}>
              {day ? <input type="radio" name={name} value={day} checked={day === value} onChange={() => onValueChange(day)} aria-label={`${dayText(day, bath.locale)}${why ? `, ${why.toLowerCase()}` : ""}`} className="peer absolute inset-0 z-10 cursor-pointer opacity-0" /> : null}
              <span aria-hidden="true" className={cn(CORNER, RING, "flex h-[4.6rem] flex-col items-center justify-center text-[13px] leading-tight transition-colors duration-150 forced-colors:peer-checked:outline-2 peer-checked:bg-(--ink) peer-checked:text-(--on-ink) peer-hover:not-peer-checked:bg-(--sea-lift)", why && "not-peer-checked:text-(--sea-soft)")}>
                {day && (
                  <>
                    <span>{dayText(day, bath.locale, { weekday: "short" })}</span>
                    <span className={cn("text-[23px] leading-[1.15] font-semibold tabular-nums", why && "line-through decoration-1")}>{Number(day.slice(8))}</span>
                    <span className="text-[12px]">{why ?? (i === 0 || day.endsWith("-01") ? dayText(day, bath.locale, { month: "short" }) : "\u00a0")}</span>
                  </>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const SHORT: Record<Not, string> = { past: "Over", shut: "Shut", full: "Full", few: "", first: "Deep" };
/** After the hour: "16:00 is full". */
export const LONG: Record<Not, string> = { past: "is over", shut: "is shut", full: "is full", few: "has too few places for you", first: "is not for a first time" };

export interface TideColumnsProps {
  bath: Bath;
  sessions: Session[];
  value: string | null;
  onValueChange: (id: string) => void;
  why: (s: Session) => Not | null;
  /** False while the number of places left is not known. */
  known: boolean;
  /** The session somebody has already. */
  mine?: string;
}

export function TideColumns({ bath, sessions, value, onValueChange, why, known, mine }: TideColumnsProps) {
  const name = useId();
  // Every hour has its own place in the row, so that the tide moves along it from day to day.
  const slots = useMemo(() => [...new Set(bath.times.flat())].sort(), [bath.times]);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Session</legend>
      <div className="grid gap-1 @min-[44rem]/bath:gap-3" style={{ gridTemplateColumns: `repeat(${slots.length || 1}, minmax(0, 1fr))` }}>
        {slots.map((time) => {
          const s = sessions.find((x) => x.time === time);
          const not = s ? why(s) : null;
          const chosen = !!s && s.id === value;
          const off = !!not && s?.id !== mine;
          return (
            <label key={time} className={cn("relative block min-w-0", s && !off && "cursor-pointer")}>
              {s && (
                <input
                  type="radio"
                  name={name}
                  value={s.id}
                  checked={chosen}
                  disabled={off}
                  onChange={() => onValueChange(s.id)}
                  aria-label={`${s.time}, ${steps(s.wet)} under water, ${s.state.name.toLowerCase()}${off ? `, ${LONG[not]}${not === "shut" ? `: ${s.state.shut}` : ""}` : known ? `, ${s.left} left` : ""}${s.id === mine ? ", yours" : ""}`}
                  className="peer absolute inset-0 z-10 size-full cursor-[inherit] opacity-0"
                />
              )}
              <span aria-hidden="true" className={cn("block text-center text-[10px] leading-5 tracking-[-0.02em] tabular-nums @min-[23rem]/bath:text-[12px] @min-[23rem]/bath:tracking-normal @min-[44rem]/bath:text-[15px] @min-[44rem]/bath:leading-6", chosen ? "font-semibold" : "text-(--sea-soft)")}>
                {time}
              </span>
              <span
                aria-hidden="true"
                data-light={s?.light}
                className={cn(
                  CORNER,
                  RING,
                  // Clear of the frame around the chosen one, which is where the focus always is.
                  "peer-focus-visible:outline-offset-[5px] relative mt-1 block h-44 forced-color-adjust-none overflow-clip bg-(--air) text-(--tick) transition-[box-shadow,opacity] duration-200 data-[light=dusk]:bg-(--air-dusk) data-[light=night]:bg-(--air-night) data-[light=night]:text-(--tick-night) @min-[44rem]/bath:h-56",
                  chosen ? "shadow-[0_0_0_3px_var(--ink)]" : "peer-enabled:peer-hover:shadow-[0_0_0_2px_var(--ink)]",
                  off && "opacity-45",
                  !s && "bg-transparent shadow-[inset_0_0_0_1px_var(--sea-line)]",
                )}
              >
                {s && (
                  <>
                    <span
                      className="absolute inset-0 bg-(--deep) transition-transform duration-700 ease-[cubic-bezier(.3,.9,.3,1)] [[data-light=night]>&]:bg-(--deep-night) motion-reduce:transition-none"
                      style={{ transform: `translateY(${((1 - s.level) * 100).toFixed(2)}%)` }}
                    >
                      <span className="absolute inset-x-0 top-0 h-[3px] bg-(--crest)" />
                      <span className={cn("absolute start-1/2 top-0 size-5 -translate-x-1/2 -translate-y-[62%] rounded-full bg-(--float) shadow-[inset_0_4px_0_var(--float-top)] transition-[scale,opacity] duration-300 motion-reduce:transition-none @min-[44rem]/bath:size-7 @min-[44rem]/bath:shadow-[inset_0_6px_0_var(--float-top)] rtl:translate-x-1/2", chosen ? "scale-100" : "scale-50 opacity-0")} />
                    </span>
                    {/* The marks on the wall: one for each step. */}
                    <span className="absolute inset-y-0 end-0 w-1.5 opacity-70 @min-[44rem]/bath:w-3" style={{ background: `repeating-linear-gradient(to top, transparent 0 calc(100% / ${bath.steps.count} - 1px), currentColor calc(100% / ${bath.steps.count} - 1px) calc(100% / ${bath.steps.count}))` }} />
                  </>
                )}
              </span>
              <span aria-hidden="true" className={cn("mt-1.5 block text-center", off && "text-(--sea-soft)")}>
                <span className={cn("block h-8 text-[24px] leading-8 font-semibold tabular-nums @min-[44rem]/bath:h-10 @min-[44rem]/bath:text-[32px] @min-[44rem]/bath:leading-10", off && not !== "few" && "font-normal")}>{s ? s.wet : ""}</span>
                <span className="block h-4 text-[11px] leading-4 whitespace-nowrap tabular-nums @min-[44rem]/bath:text-[13.5px]">{!s ? "" : s.id === mine ? "Yours" : off && not !== "few" ? (not === "shut" && s.wet === 0 ? "No sea" : SHORT[not]) : known ? `${s.left} left` : "\u00a0"}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
