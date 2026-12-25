"use client";
/** @registry part-of="template-museum" */
/* The calendar: two weeks of days as keys on a rack. A shut day is a bare hook; the picked one leaves its painted outline behind. */
import { useRef, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { holidayOn } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { DayPlaces, Museum } from "./museum-data";
import { clock, dayText, isFree, minutes, openOn, slotsOn, type Clock } from "./museum-utils";
import { BareHook, HangingKey, layDay } from "./day-key";

export interface CabinetProps {
  museum: Museum;
  days: readonly string[];
  /** Undefined while the places are being read. */
  places?: readonly DayPlaces[];
  now: Clock | null;
  value: string | null;
  /** `pressed` is false when the arrow keys moved to it. */
  onValueChange: (day: string, pressed: boolean) => void;
}

export function Cabinet({ museum: m, days, places, now, value, onValueChange }: CabinetProps) {
  const today = now?.day;
  const rack = useRef<HTMLDivElement>(null);
  const open = days.map((d) => openOn(m, d));
  // The closing time of most days in the regular week; only another one is worth a word on the tag.
  const ends = m.hours.map((h) => minutes(h.end) || 1440);
  const usual = [...ends].sort((a, b) => ends.filter((x) => x === b).length - ends.filter((x) => x === a).length || a - b)[0];
  const tallest = Math.max(1, ...days.map((d) => layDay(m, d, slotsOn(m, d)).length));
  const usable = days.filter((_, i) => open[i]);
  const stop = value && usable.includes(value) ? value : usable[0];

  const onKeyDown = (e: KeyboardEvent, day: string) => {
    const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    let to: string | undefined;
    if (e.key === "Home") to = usable[0];
    else if (e.key === "End") to = usable.at(-1);
    else if (by) {
      // Past a bare hook the hand goes on to the next key, in the same direction.
      for (let i = days.indexOf(day) + by; i >= 0 && i < days.length; i += Math.sign(by)) {
        if (open[i]) {
          to = days[i];
          break;
        }
      }
      e.preventDefault();
    }
    if (!to) return;
    e.preventDefault();
    onValueChange(to, false);
    rack.current?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
  };

  return (
    <div ref={rack} role="radiogroup" aria-label="Day" aria-busy={!places || undefined} className="grid grid-cols-7 gap-y-6 @min-[60rem]/ward:grid-cols-14">
      {days.map((day, i) => {
        const o = open[i];
        const on = day === value;
        // What is over today is filed off the key.
        const past = (time: string) => !!now && day === now.day && minutes(time) + m.entry.every <= now.minute;
        const slots = places?.find((p) => p.day === day)?.slots.map((s) => (past(s.time) ? { ...s, left: 0, held: 0 } : s));
        const over = !!o && past(slotsOn(m, day).at(-1) ?? "00:00");
        const left = slots?.reduce((a, s) => a + s.left, 0);
        const holiday = holidayOn(day, m.holidays);
        const free = isFree(m, day);
        // The one thing about this day that is not like the others, printed on the tag.
        const word = !o ? "Shut" : over ? "Over" : slots && !left ? "Full" : free ? "Free" : o.to !== usual ? `Till ${clock(o.to)}` : "";
        return (
          <button
            key={day}
            type="button"
            role="radio"
            aria-checked={on}
            aria-disabled={!o || undefined}
            tabIndex={day === stop ? 0 : -1}
            data-day={day}
            onClick={() => o && onValueChange(day, true)}
            onKeyDown={(e) => onKeyDown(e, day)}
            aria-label={`${day === today ? "Today, " : ""}${dayText(day, m.locale)}. ${!o ? `Shut${holiday ? `, ${holiday.name}` : ""}` : `Open ${clock(o.from)} to ${clock(o.to)}${holiday ? `, ${holiday.name}` : ""}${free ? ", free for everybody" : ""}${over ? ", over for today" : left === undefined ? "" : left ? `, ${left} places left` : ", full"}`}`}
            className={cn("group relative flex min-w-0 flex-col rounded-[min(8px,calc(var(--radius,1rem)*99))] pb-2 text-center outline-offset-0!", o ? "cursor-pointer" : "cursor-not-allowed", focusRing)}
          >
            <span className={cn("mx-auto grid w-full max-w-[4.5rem] justify-items-center rounded-[5px] px-0.5 py-1.5 text-[12px] leading-none transition-colors duration-(--su-dur-fast)", on ? "bg-(--tag) text-(--tag-ink)" : "text-(--wall-ink) group-hover:bg-(--wall-shadow)", !o && "opacity-75 group-hover:bg-transparent")}>
              <span>{day === today ? "Today" : dayText(day, m.locale, { weekday: "short" })}</span>
              <span className="mt-1 font-(family-name:--display) text-[21px] font-medium tabular-nums">{Number(day.slice(8))}</span>
            </span>
            <span className="relative mt-1.5 block h-4 text-[11.5px] leading-4 font-medium whitespace-nowrap text-(--wall-ink)">{word || (Number(day.slice(8)) === 1 ? dayText(day, m.locale, { month: "short" }) : "")}</span>
            {/* The rail runs through every column, so the hooks hang from one bar. */}
            <span aria-hidden="true" className="mt-1.5 block h-2 bg-(--rail-wall) group-first:rounded-s-full group-last:rounded-e-full" />
            <span className={cn("block origin-top px-px @min-[60rem]/ward:px-1.5", o && !on && "transition-transform duration-300 ease-(--su-ease-out) group-hover:rotate-[2.5deg] motion-reduce:transition-none motion-reduce:group-hover:rotate-0")}>{o ? <HangingKey museum={m} day={day} slots={slots} tallest={tallest} ghost={on} /> : <BareHook />}</span>
          </button>
        );
      })}
    </div>
  );
}
