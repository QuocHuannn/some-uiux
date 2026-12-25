"use client";
/** @registry part-of="template-museum" */
/*
 * A day as a key. The blade is as long as the museum is open, every ticket time is a tooth as deep as the places left in
 * it, and the last stretch without a tooth is the hour before closing when nobody is let in any more. Hanging in the
 * cabinet it is drawn small and upright; picked, it lies on the counter with the times printed under the teeth.
 */
import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { DayPlaces, Event, Museum, Party, Slot } from "./museum-data";
import { clock, dayText, isFree, minutes, needs, openOn, partySize, slotState, slotsOn, type Clock, type SlotState } from "./museum-utils";

/** One gradient of each metal for the whole page. */
export const Metals = () => (
  <svg aria-hidden="true" width="0" height="0" className="absolute">
    <defs>
      {(["brass", "steel"] as const).map((metal) => (
        <linearGradient key={metal} id={`su-ward-${metal}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`var(--${metal}-hi)`} />
          <stop offset=".45" stopColor={`var(--${metal})`} />
          <stop offset="1" stopColor={`var(--${metal}-lo)`} />
        </linearGradient>
      ))}
    </defs>
  </svg>
);

/** Even one place shows as a nick; none at all is cut down to the spine. */
const depth = (s: Slot) => (s.left <= 0 ? 0 : Math.max(0.05, s.left / s.total));

/** The cut edge of a blade. `u` runs along it in teeth, `v` across it from 0 at the back to 1 at a full tooth. */
function cut(depths: readonly number[], length: number, spine: number, at: (u: number, v: number) => string): string {
  const v = (d: number) => spine + (1 - spine) * d;
  const edge = depths.flatMap((d, i) => [at(i + 0.17, v(d)), at(i + 0.83, v(d))]);
  return `M${[at(0, 0), at(0, spine), ...edge, at(depths.length + 0.1, spine), at(length - 0.55, spine), at(length, spine / 2), at(length - 0.55, 0)].join("L")}Z`;
}

/**
 * How a day lies along its blade. A tooth stands where its time is, so a lunch break stays a gap; the tip is what is
 * left until closing, and one tooth long at least, or the blade would have no end.
 */
export function layDay(m: Museum, day: string, times: readonly string[]): { columns: number[]; length: number } {
  const open = openOn(m, day);
  if (!open) return { columns: [], length: 0 };
  const columns = times.map((t) => Math.floor((minutes(t) - open.from) / m.entry.every));
  return { columns, length: Math.max(Math.ceil((open.to - open.from) / m.entry.every), (columns.at(-1) ?? -1) + 2) };
}
/** Depth by column, with nothing cut where nobody is let in. */
const teethOf = (slots: readonly Slot[], columns: readonly number[]) => {
  const teeth = Array<number>((columns.at(-1) ?? -1) + 1).fill(0);
  slots.forEach((s, i) => (teeth[columns[i]!] = depth(s)));
  return teeth;
};

/** The small one on its hook. `slots` undefined draws a blank: the shape without the cuts, while places are read. */
export function HangingKey({ museum: m, day, slots, tallest, ghost }: { museum: Museum; day: string; slots?: readonly Slot[]; /** Length in teeth of the longest key beside it. */ tallest: number; /** Only the painted outline that is left while the key is on the counter. */ ghost?: boolean }) {
  const { columns, length: span } = layDay(m, day, slots?.map((s) => s.time) ?? slotsOn(m, day));
  const metal = isFree(m, day) ? "steel" : "brass";
  const teeth = slots ? teethOf(slots, columns) : [];
  // A museum with six times a day gets a stubbier key, not a stump.
  const step = Math.max(8, 120 / tallest);
  const height = 66 + tallest * step;
  const blade = cut(teeth, span, 0.36, (u, v) => `${(29 + v * 34).toFixed(1)} ${(60 + u * step).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 72 ${height}`} aria-hidden="true" className="mx-auto block w-full max-w-[72px] overflow-visible">
      <g fill={ghost ? "var(--wall-shadow)" : slots ? `url(#su-ward-${metal})` : "var(--wall-shadow)"} className={cn(!ghost && slots && "drop-shadow-[2px_4px_2px_var(--wall-shadow)]")}>
        <path fillRule="evenodd" d="M36 4a25 25 0 1 1 0 50a25 25 0 1 1 0-50Zm0 11a14 14 0 1 0 0 28a14 14 0 1 0 0-28Z" />
        <path d="M27 52h20v5.5H27Z" />
        <path d={blade} />
      </g>
      {!ghost && slots && <path d={`M33 62V${(60 + span * step - 6).toFixed(1)}`} stroke={`var(--${metal}-lo)`} strokeWidth="1.4" fill="none" opacity=".7" />}
      {/* The hook goes over the bow, so the key hangs and does not float. */}
      <path d="M36 -4v13a6.5 6.5 0 0 0 6.5 6.5" stroke="var(--hook)" strokeWidth="3.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export const BareHook = () => (
  <svg viewBox="0 0 72 40" aria-hidden="true" className="mx-auto block w-full max-w-[72px] overflow-visible">
    <path d="M36 -4v13a6.5 6.5 0 0 0 6.5 6.5" stroke="var(--hook)" strokeWidth="3.4" strokeLinecap="round" fill="none" opacity=".75" />
  </svg>
);

const NOTE: Record<Exclude<SlotState, "open" | "short" | "members"> | "yours", string> = { gone: "Over", full: "Full", yours: "Yours" };

export interface DayKeyProps {
  museum: Museum;
  places: DayPlaces;
  party: Party;
  now: Clock | null;
  value: string | null;
  /** The time a visit that is being moved has now: marked, and not there to be picked again. */
  own?: string;
  onValueChange: (time: string) => void;
  events: readonly Event[];
  id?: string;
  /** Says which rule the dashed line stands for. */
  children?: ReactNode;
}

/** The day on the counter: a radio group of times that is also the blade. Lies flat on a wide page and stands up on a phone. */
export function DayKey({ museum: m, places, party, now, value, own, onValueChange, events, id, children }: DayKeyProps) {
  const group = useRef<HTMLDivElement>(null);
  const { day, slots } = places;
  const open = openOn(m, day);
  if (!open) return null;
  const { columns, length: span } = layDay(m, day, slots.map((s) => s.time));
  const states = slots.map((s) => (s.time === own ? "yours" : slotState(m, day, s, party, now)));
  const metal = isFree(m, day) ? "steel" : "brass";
  const teeth = teethOf(slots, columns);
  const total = slots[0]?.total ?? 1;
  // Whatever the house calls the people it keeps places for: members, friends, patrons.
  const kept = `${m.tickets.find((t) => t.member)?.name ?? "Member"}s`;
  const people = partySize(party);
  const need = Math.min(1, needs(m, party, { held: 0 }) / total);
  const picked = slots.findIndex((s) => s.time === value);
  const usable = states.map((s, i) => (s === "open" ? i : -1)).filter((i) => i >= 0);
  const stop = usable.includes(picked) ? picked : usable[0];
  const SPINE = 0.34;
  const flat = (u: number, v: number) => `${(u * 100).toFixed(1)} ${(v * 100).toFixed(1)}`;
  const upright = (u: number, v: number) => `${(v * 100).toFixed(1)} ${(u * 100).toFixed(1)}`;
  const tooth = (at: typeof flat, i: number, d: number) => {
    const v = SPINE + (1 - SPINE) * d;
    return `M${at(i + 0.17, 0)}L${at(i + 0.17, v)}L${at(i + 0.83, v)}L${at(i + 0.83, 0)}Z`;
  };

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const at = usable.indexOf(i);
    const next = step ? usable[(at + step + usable.length) % usable.length] : e.key === "Home" ? usable[0] : e.key === "End" ? usable.at(-1) : undefined;
    const slot = next === undefined ? undefined : slots[next];
    if (!slot) return;
    e.preventDefault();
    onValueChange(slot.time);
    group.current?.querySelector<HTMLElement>(`[data-time="${slot.time}"]`)?.focus();
  };

  const blade = (at: typeof flat, view: string, className: string) => (
    <svg viewBox={view} preserveAspectRatio="none" aria-hidden="true" className={cn("pointer-events-none absolute overflow-visible", className)}>
      <path d={cut(teeth, span, SPINE, at)} fill={`url(#su-ward-${metal})`} />
      <path d={`M${at(0.1, SPINE * 0.62)}L${at(span - 0.7, SPINE * 0.62)}`} stroke={`var(--${metal}-lo)`} strokeWidth="2" vectorEffect="non-scaling-stroke" opacity=".75" />
      {slots.map((s, i) => (states[i] === "gone" || states[i] === "short") && <path key={s.time} d={tooth(at, columns[i]!, depth(s))} fill="var(--background)" opacity=".62" />)}
      {picked >= 0 && <path d={tooth(at, columns[picked]!, depth(slots[picked]!))} fill="var(--picked)" />}
      {people > 0 && <path d={`M${at(0, SPINE + (1 - SPINE) * need)}L${at(teeth.length + 0.1, SPINE + (1 - SPINE) * need)}`} stroke="var(--foreground)" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
    </svg>
  );

  return (
    <div key={day} id={id} className="su-ward-lay">
      <div className="@min-[60rem]/ward:grid @min-[60rem]/ward:grid-cols-[10.5rem_minmax(0,1fr)]">
        {/* The bow carries the date. On a phone it sits on top of the blade. */}
        <div className="relative ms-[4.25rem] h-28 w-28 @max-[60rem]/ward:-mb-1 @min-[60rem]/ward:ms-0 @min-[60rem]/ward:h-44 @min-[60rem]/ward:w-44">
          <svg viewBox="0 0 176 176" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
            <path fillRule="evenodd" d="M88 2a86 86 0 1 1 0 172a86 86 0 1 1 0-172Zm0 27a59 59 0 1 0 0 118a59 59 0 1 0 0-118Z" fill={`url(#su-ward-${metal})`} />
            <path d="M158 44h24v88h-24Z" fill={`url(#su-ward-${metal})`} className="@max-[60rem]/ward:hidden" />
            <path d="M44 160h88v22h-88Z" fill={`url(#su-ward-${metal})`} className="@min-[60rem]/ward:hidden" />
          </svg>
          <p aria-hidden="true" className="absolute inset-0 grid place-content-center text-center font-(family-name:--display) leading-none">
            <span className="text-[34px] font-medium tracking-[-0.03em] @min-[60rem]/ward:text-[56px]">{Number(day.slice(8))}</span>
            <span className="mt-0.5 text-[12px] @min-[60rem]/ward:mt-1 @min-[60rem]/ward:text-[15px]">{dayText(day, m.locale, { month: "short" })}</span>
          </p>
        </div>

        <div className="relative min-w-0">
          <div
            ref={group}
            role="radiogroup"
            aria-label={`Time to come in on ${dayText(day, m.locale)}`}
            className="relative grid auto-rows-[2.75rem] grid-cols-1 @min-[60rem]/ward:auto-rows-auto @min-[60rem]/ward:grid-cols-[repeat(var(--span),minmax(0,1fr))] @min-[60rem]/ward:pt-[3.8rem]"
            style={{ "--span": span, "--upright": `${span * 44}px` } as CSSProperties}
          >
            {blade(flat, `0 0 ${span * 100} 100`, "top-[3.8rem] right-0 left-0 hidden h-40 w-full @min-[60rem]/ward:block")}
            {blade(upright, `0 0 100 ${span * 100}`, "top-0 left-[6.375rem] h-(--upright) w-[calc(100%-6.375rem-5.5rem)] max-w-72 @min-[60rem]/ward:hidden")}
            {slots.map((s, i) => {
              const state = states[i] ?? "open";
              const on = i === picked;
              const said = state === "open" || state === "short" ? `${s.left} left` : state === "members" ? kept : NOTE[state];
              return (
                <button
                  key={s.time}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-disabled={state !== "open" || undefined}
                  tabIndex={i === stop ? 0 : -1}
                  data-time={s.time}
                  aria-label={`${s.time}, ${state === "open" ? `${s.left} places left` : state === "short" ? `only ${s.left} left, not enough for ${people}` : state === "members" ? `only places kept for ${kept.toLocaleLowerCase(m.locale)}` : state === "yours" ? "the time you have now" : state === "full" ? "full" : "over"}`}
                  style={{ "--col": columns[i]! + 1 } as CSSProperties}
                  onClick={() => state === "open" && onValueChange(s.time)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "group relative z-10 row-start-(--col) grid h-11 @min-[60rem]/ward:col-start-(--col) @min-[60rem]/ward:row-start-1 grid-cols-[3.75rem_1fr_5rem] items-center gap-1.5 rounded-[min(6px,calc(var(--radius,1rem)*99))] text-start text-[14px] tabular-nums @min-[60rem]/ward:block @min-[60rem]/ward:h-52 @min-[60rem]/ward:pt-[10.5rem] @min-[60rem]/ward:text-center",
                    state === "open" ? "cursor-pointer hover:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]" : "cursor-not-allowed",
                    focusRing,
                  )}
                >
                  <span className={cn("ps-1 text-[16px] font-semibold @min-[60rem]/ward:block @min-[60rem]/ward:ps-0 @min-[60rem]/ward:text-[14px]", on && "font-bold underline decoration-2 underline-offset-4", state !== "open" && state !== "yours" && "font-normal text-muted-foreground line-through")}>{s.time}</span>
                  <span className={cn("col-start-3 text-end text-[13.5px] @min-[60rem]/ward:mt-1 @min-[60rem]/ward:block @min-[60rem]/ward:text-center @min-[60rem]/ward:text-[11.5px]", state === "open" ? "text-foreground" : "text-muted-foreground")}>{said}</span>
                </button>
              );
            })}
            <p className="row-start-(--tip) flex items-center justify-end text-[13px] leading-snug text-muted-foreground @min-[60rem]/ward:col-[var(--tip)/-1] @min-[60rem]/ward:row-start-1 @min-[60rem]/ward:block @min-[60rem]/ward:ps-1 @min-[60rem]/ward:pt-[10.5rem] @min-[60rem]/ward:text-[12px]" style={{ "--tip": teeth.length + 1 } as CSSProperties}>
              Doors shut {clock(open.to)}
            </p>
          </div>
          {children}
          <DayEvents events={events} axis={{ from: open.from, to: open.from + span * m.entry.every }} from={value} />
        </div>
      </div>
    </div>
  );
}

/** What is on, laid under the hours it happens in. */
function DayEvents({ events, axis, from }: { events: readonly Event[]; axis: { from: number; to: number }; from: string | null }) {
  const at = (t: number) => ((t - axis.from) / (axis.to - axis.from)) * 100;
  if (!events.length) return <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">Nothing announced for this day, which makes it a good one for the cases.</p>;
  return (
    <ul className="mt-6 grid gap-x-8 gap-y-5 @min-[60rem]/ward:mt-4 @min-[60rem]/ward:gap-y-4">
      {events.map((e) => {
        const start = minutes(e.time);
        const missed = from !== null && start < minutes(from);
        return (
          <li key={e.id} className="relative min-w-0 border-s-[6px] border-(--rail) ps-3 @min-[60rem]/ward:border-s-0 @min-[60rem]/ward:ps-0 @min-[60rem]/ward:pt-3">
            <span aria-hidden="true" className={cn("absolute top-0 hidden h-1.5 rounded-full bg-(--rail) @min-[60rem]/ward:block", missed && "opacity-35")} style={{ left: `${at(start)}%`, width: `${at(start + e.minutes) - at(start)}%` }} />
            <div className="@min-[60rem]/ward:ms-(--at) @min-[60rem]/ward:max-w-[27rem]" style={{ "--at": `${Math.min(at(start), 64)}%` } as CSSProperties}>
              <h3 className={cn("text-[16px] leading-snug font-semibold", missed && "text-muted-foreground")}>
                <span className="tabular-nums">{e.time}</span> {e.title}
              </h3>
              <p className="mt-0.5 text-[14.5px] leading-relaxed text-muted-foreground">
                {missed ? `Starts before you come in at ${from}. ` : ""}
                {e.line} {e.room}, {e.minutes} minutes.
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
