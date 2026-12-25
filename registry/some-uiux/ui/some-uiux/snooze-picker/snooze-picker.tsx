"use client";
/** @registry name="snooze-picker" type="ui" title="Snooze Picker" description="Snooze something until later today, tomorrow, the weekend, next week or a date and time of your own, with every preset worked out in the reader's time zone: a time the clocks skip moves forward and says so, a repeated hour takes the first, Tomorrow after midnight means this morning, and limits are shown on the presets they rule out." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/snooze-picker.tsx @e12e427. Rewritten on the kit Popover, Button, Calendar and TimePicker and the timezone-picker zoned-time engine: no clock or zone read during render (labels appear after mount, in the reader's zone unless `timeZone` is given); presets frozen while the panel is open; min/max mark presets instead of being ignored; the custom view explains skipped and repeated times, a time that has passed and limits; roving focus in the menu; focus goes to Back on the custom view and returns to its row; changes are announced once (opt out with `announce`). */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Popover } from "../popover";
import { Calendar } from "../calendar/calendar";
import { TimePicker } from "../time-picker/time-picker";
import { splitZone, useMinute, usesTwelveHours } from "../timezone-picker/timezone-picker";
import { addDays, currentZoneName, deviceTimeZone, formatOffset, isValidTimeZone, offsetAt, wallAt, zonedFormat, type Wall } from "../timezone-picker/zoned-time";
import { DEFAULT_SNOOZE_PRESETS, DEFAULT_SNOOZE_TIMES, instantOf, readClock, resolveSnoozes, snoozeProblem, snoozeWhen, type ResolvedSnooze, type SnoozePreset, type SnoozeTimes } from "./snooze-times";

export { DEFAULT_SNOOZE_PRESETS, DEFAULT_SNOOZE_TIMES, SNOOZE_LABELS, instantOf, resolveSnoozes, snoozeProblem, snoozeWhen, type ResolvedSnooze, type SnoozeCustomPreset, type SnoozePreset, type SnoozePresetId, type SnoozeTimes, type WallFit } from "./snooze-times";

/** Every visible and spoken string. `{when}`, `{zone}`, `{offset}`, `{time}`, `{shifted}` and `{limit}` are filled in. */
export const SNOOZE_MESSAGES = {
  placeholder: "Snooze",
  snoozed: "Snoozed",
  menu: "Snooze until",
  custom: "Pick date and time…",
  customTitle: "Pick a date and time",
  back: "Back to presets",
  date: "Date",
  time: "Time",
  cancel: "Cancel",
  save: "Snooze",
  clear: "Don't snooze",
  today: "Today",
  tomorrow: "Tomorrow",
  zone: "Times in {zone} ({offset})",
  gap: "Clocks go forward that night, so {time} does not happen: snoozes until {shifted}.",
  repeat: "Clocks go back that night, so {time} happens twice: snoozes until the first.",
  past: "That time has already passed.",
  early: "Not before {limit}.",
  late: "Not after {limit}.",
  noTime: "Choose a time.",
  blockedEarly: "Too soon",
  blockedLate: "Too late",
  announce: "Snoozed until {when}.",
  cleared: "Not snoozed.",
};
export type SnoozeMessages = typeof SNOOZE_MESSAGES;

const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);
const pad = (n: number) => String(n).padStart(2, "0");
/** A wall date carried in a local Date, the form Calendar works in (its own day, never an instant). */
const noSubscribe = () => () => {};
const serverZone = () => null;
const carrier = (d: Pick<Wall, "year" | "month" | "day">) => new Date(d.year, d.month - 1, d.day);

export interface SnoozePickerProps {
  /** The snooze-until instant, or null when not snoozed. */
  value?: Date | null;
  defaultValue?: Date | null;
  /** A preset, a custom pick or a clear. `preset` is the preset id, "custom" or "clear". */
  onValueChange?: (value: Date | null, detail: { preset: string }) => void;
  /** Presets in order. Default later today, tomorrow, this weekend, next week. */
  presets?: readonly SnoozePreset[];
  /** Morning and evening times, the late-night cut-off, weekend and week start. */
  times?: SnoozeTimes;
  /** IANA zone the presets and the custom time are in. Default: the reader's zone (read after mount). */
  timeZone?: string;
  locale?: string;
  /** 12 or 24-hour clock. Default: the locale's habit. */
  hourCycle?: 12 | 24;
  /** Earliest and latest snooze. Presets outside are shown but cannot be picked. */
  min?: Date;
  max?: Date;
  /** Pins the clock (ms or Date), for demos and tests. Default: the real time, refreshed on the minute. */
  now?: number | Date;
  /** Adds "Don't snooze" when something is snoozed. Default true. */
  clearable?: boolean;
  /** Minutes the custom time steps by. Default 15. */
  minuteStep?: number;
  /** Speak the result after a pick. Default true. */
  announce?: boolean;
  size?: "sm" | "md" | "lg";
  align?: "start" | "center" | "end";
  disabled?: boolean;
  id?: string;
  /** Submits the instant as ISO 8601 through a hidden input. */
  name?: string;
  messages?: Partial<SnoozeMessages>;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}

const ClockIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8l2.25 1.5" />
  </svg>
);

const ROW = "relative flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-start text-[13.5px] outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted focus-visible:bg-muted aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent";

export function SnoozePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  presets = DEFAULT_SNOOZE_PRESETS,
  times,
  timeZone,
  locale,
  hourCycle,
  min,
  max,
  now: nowProp,
  clearable = true,
  minuteStep = 15,
  announce = true,
  size = "md",
  align = "start",
  disabled = false,
  id,
  name,
  messages,
  className,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
}: SnoozePickerProps) {
  const t = { ...SNOOZE_MESSAGES, ...messages };
  const [inner, setInner] = useState<Date | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : inner;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"presets" | "custom">("presets");
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState("");
  const base = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const customRowRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"back" | "custom" | null>(null);

  // The clock and the reader's zone are read after mount only; until then the trigger shows no relative time.
  const minute = useMinute();
  const clock = nowProp === undefined ? minute : +nowProp;
  // The reader's zone, known only in the browser (null on the server and during hydration).
  const device = useSyncExternalStore(noSubscribe, deviceTimeZone, serverZone);
  const zone = timeZone && isValidTimeZone(timeZone) ? currentZoneName(timeZone) : device;
  const twelve = usesTwelveHours(locale, hourCycle);
  // Presets stay as they were when the panel opened, so a row does not change or vanish under the pointer on the minute.
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const listNow = openedAt ?? clock;
  const minMs = min ? +min : undefined;
  const maxMs = max ? +max : undefined;

  const when = (at: number, from: number) => (zone ? snoozeWhen(at, from, zone, { locale, twelve, today: t.today, tomorrow: t.tomorrow }) : "");
  const list: ResolvedSnooze[] = open && listNow !== null && zone ? resolveSnoozes(presets, listNow, zone, { times, min: minMs, max: maxMs }) : [];
  const selectedIndex = value ? list.findIndex((p) => Math.abs(p.at - +value) < 60_000) : -1;

  // Custom view: a wall date and a "HH:mm" time in the zone.
  const [date, setDate] = useState<Pick<Wall, "year" | "month" | "day"> | null>(null);
  const [time, setTime] = useState("");
  const custom = date && zone && /^\d{2}:\d{2}$/.test(time) ? instantOf(date, ...readClock(time, "00:00"), zone) : null;
  const problem = custom && listNow !== null ? snoozeProblem(custom.at, clock ?? listNow, minMs, maxMs) : null;
  // `in_` "UTC" writes a bare wall time (one the clocks skip has no instant in the zone) the way the other times read.
  const clockText = (at: number, in_ = zone) => (in_ ? zonedFormat(in_, { hour: twelve ? "numeric" : "2-digit", minute: "2-digit", hourCycle: twelve ? "h12" : "h23" }, locale).format(at) : "");
  const limitText = (at: number) => (zone && listNow !== null ? when(at, listNow) : "");
  const customNote = !custom
    ? time && !/^\d{2}:\d{2}$/.test(time)
      ? t.noTime
      : ""
    : problem === "past"
      ? t.past
      : problem === "early"
        ? fill(t.early, { limit: limitText(minMs!) })
        : problem === "late"
          ? fill(t.late, { limit: limitText(maxMs!) })
          : custom.fit === "gap"
            ? fill(t.gap, { time: clockText(Date.UTC(2000, 0, 1, ...readClock(time, "00:00")), "UTC"), shifted: clockText(custom.at) })
            : custom.fit === "repeat"
              ? fill(t.repeat, { time: clockText(custom.at) })
              : "";
  const canSave = !!custom && !problem;

  const openChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setOpenedAt(clock);
      setView("presets");
    } else {
      setOpenedAt(null);
    }
  };

  // On open, the roving stop is the snoozed row, else the first that can be picked.
  const [seenOpen, setSeenOpen] = useState(false);
  if (open !== seenOpen) {
    setSeenOpen(open);
    if (open) {
      const first = list.findIndex((p) => !p.blocked);
      setActive(selectedIndex >= 0 ? selectedIndex : first >= 0 ? first : list.length);
    }
  }

  useEffect(() => {
    if (!focusAfter.current) return;
    const target = focusAfter.current === "back" ? backRef.current : customRowRef.current;
    focusAfter.current = null;
    target?.focus({ preventScroll: true });
  }, [view]);

  const commit = (next: Date | null, preset: string) => {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next, { preset });
    if (announce) setStatus(next && zone && clock !== null ? fill(t.announce, { when: when(+next, clock) }) : t.cleared);
    openChange(false);
    // The row goes away with the panel: the button that shows the new time keeps the focus.
    triggerRef.current?.focus();
  };

  const toCustom = () => {
    const start = value && zone ? wallAt(+value, zone) : null;
    const tomorrow = list.find((p) => p.id === "tomorrow" || p.id === "this-morning");
    const fallback = zone && listNow !== null ? addDays(wallAt(listNow, zone), 1) : null;
    setDate(start ?? (tomorrow ? tomorrow.wall : fallback));
    // The morning setting may be written "9:00"; the time field takes "HH:mm".
    const [mh, mm] = readClock(times?.morning, DEFAULT_SNOOZE_TIMES.morning);
    setTime(start ? `${pad(start.hour)}:${pad(start.minute)}` : `${pad(mh)}:${pad(mm)}`);
    focusAfter.current = "back";
    setView("custom");
  };

  const toPresets = () => {
    focusAfter.current = "custom";
    setActive(list.length);
    setView("presets");
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const go = (i: number) => {
      e.preventDefault();
      const n = (i + items.length) % items.length;
      setActive(n);
      items[n]?.focus();
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
  };

  const label = value && zone && clock !== null ? when(+value, clock) : value ? t.snoozed : t.placeholder;
  const zoneLine = zone && listNow !== null ? fill(t.zone, { zone: zone === "UTC" ? "UTC" : splitZone(zone).city, offset: formatOffset(offsetAt(listNow, zone)) }) : "";
  const today = zone && listNow !== null ? wallAt(listNow, zone) : null;
  const calendarMin = today ? carrier(minMs !== undefined && zone && minMs > listNow! ? wallAt(minMs, zone) : today) : undefined;
  const calendarMax = maxMs !== undefined && zone ? carrier(wallAt(maxMs, zone)) : undefined;
  const noteId = `${base}-note`;

  return (
    <span data-slot="snooze-picker" className={cn("inline-flex min-w-0", className)}>
      <Popover
        open={open}
        onOpenChange={openChange}
        align={align}
        aria-label={view === "custom" ? t.customTitle : t.menu}
        className={cn("p-1.5", view === "presets" ? "w-72 max-w-[calc(100vw-16px)]" : "w-auto max-w-[calc(100vw-16px)]")}
        trigger={
          <Button
            ref={triggerRef}
            id={id}
            variant="secondary"
            size={size}
            disabled={disabled}
            icon={<ClockIcon />}
            aria-label={ariaLabel ? `${ariaLabel}: ${label}` : undefined}
            aria-describedby={describedBy}
            className={cn("max-w-full min-w-0 justify-start", !value && "text-muted-foreground")}
          >
            <span className="truncate tabular-nums">{label}</span>
          </Button>
        }
      >
        {view === "presets" ? (
          <div className="grid gap-1">
            <div ref={menuRef} role="menu" aria-label={t.menu} aria-orientation="vertical" onKeyDown={onMenuKey} className="grid">
              {list.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  data-row=""
                  role="menuitemradio"
                  aria-checked={i === selectedIndex}
                  aria-disabled={p.blocked ? true : undefined}
                  tabIndex={active === i ? 0 : -1}
                  onFocus={() => setActive(i)}
                  onClick={() => !p.blocked && commit(new Date(p.at), p.id)}
                  className={cn(ROW, focusRing, "focus-visible:outline-offset-[-2px]")}
                >
                  <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-foreground">
                    {i === selectedIndex && (
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    )}
                  </span>
                  <span className={cn("min-w-0 flex-1 truncate font-medium", p.blocked && "text-muted-foreground")}>{p.label}</span>
                  <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{p.blocked ? (p.blocked === "early" ? t.blockedEarly : t.blockedLate) : when(p.at, listNow!)}</span>
                </button>
              ))}
              {list.length > 0 && <div role="separator" className="mx-2 my-1 h-px bg-border" />}
              <button
                ref={customRowRef}
                type="button"
                data-row=""
                role="menuitem"
                aria-haspopup="dialog"
                tabIndex={active === list.length ? 0 : -1}
                onFocus={() => setActive(list.length)}
                onClick={toCustom}
                className={cn(ROW, focusRing, "focus-visible:outline-offset-[-2px]")}
              >
                <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-muted-foreground [&>svg]:size-4">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="2" />
                    <path d="M2.25 6.5h11.5M5.5 2v2.5M10.5 2v2.5" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 truncate">{t.custom}</span>
              </button>
              {clearable && value && (
                <button
                  type="button"
                  data-row=""
                  role="menuitem"
                  tabIndex={active === list.length + 1 ? 0 : -1}
                  onFocus={() => setActive(list.length + 1)}
                  onClick={() => commit(null, "clear")}
                  className={cn(ROW, focusRing, "text-muted-foreground focus-visible:outline-offset-[-2px]")}
                >
                  <span aria-hidden="true" className="grid size-4 flex-none place-items-center [&>svg]:size-4">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="m4.5 4.5 7 7m0-7-7 7" />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1 truncate">{t.clear}</span>
                </button>
              )}
            </div>
            {zoneLine && <p className="border-t border-border px-2.5 pt-1.5 pb-0.5 text-[11.5px] text-muted-foreground">{zoneLine}</p>}
          </div>
        ) : (
          <div role="group" aria-label={t.customTitle} className="grid gap-2 p-1">
            <div className="flex items-center gap-1.5">
              <Button ref={backRef} variant="ghost" size="sm" aria-label={t.back} onClick={toPresets} icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>} />
              <span className="text-[13.5px] font-medium">{t.customTitle}</span>
            </div>
            <Calendar
              mode="single"
              className="p-1"
              value={date ? { from: carrier(date) } : null}
              onValueChange={(r) => setDate({ year: r.from.getFullYear(), month: r.from.getMonth() + 1, day: r.from.getDate() })}
              min={calendarMin}
              max={calendarMax}
              today={today ? carrier(today) : undefined}
              locale={locale}
              defaultMonth={date ? carrier(date) : undefined}
            />
            <div className="flex items-center justify-between gap-3 border-t border-border px-1 pt-2">
              <span id={`${base}-time`} className="text-[13px] text-muted-foreground">
                {t.time}
              </span>
              <TimePicker value={time} onValueChange={setTime} hourCycle={twelve ? 12 : 24} minuteStep={minuteStep} size="sm" footer={false} invalid={problem !== null} aria-labelledby={`${base}-time`} aria-describedby={customNote ? noteId : undefined} className={twelve ? "w-34" : "w-28"} />
            </div>
            <p id={noteId} aria-live="polite" className={cn("min-h-4 px-1 text-[12px] leading-snug", problem ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
              {customNote || zoneLine}
            </p>
            <div className="flex items-center justify-end gap-2 px-1 pb-0.5">
              <Button variant="secondary" size="sm" onClick={toPresets}>
                {t.cancel}
              </Button>
              <Button size="sm" aria-disabled={!canSave || undefined} aria-describedby={customNote ? noteId : undefined} onClick={() => canSave && commit(new Date(custom!.at), "custom")} className={cn(!canSave && "opacity-55")}>
                {t.save}
              </Button>
            </div>
          </div>
        )}
      </Popover>
      <span role="status" className="sr-only">
        {announce ? status : ""}
      </span>
      {name && <input type="hidden" name={name} value={value ? value.toISOString() : ""} disabled={disabled} />}
    </span>
  );
}

export default SnoozePicker;
