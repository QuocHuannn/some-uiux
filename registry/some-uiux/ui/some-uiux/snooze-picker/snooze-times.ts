import { addDays, daysBetween, resolveWall, wallAt, weekdayOf, zonedFormat, type Wall } from "../timezone-picker/zoned-time";

import { dateText } from "@/lib/some-uiux/utils";

export type SnoozePresetId = "later-today" | "tomorrow" | "this-weekend" | "next-week";

/** A preset of your own: `resolve` returns the instant (ms) for the reader's `now` in `zone`, or null to hide it. */
export interface SnoozeCustomPreset {
  id: string;
  label: string;
  resolve: (now: number, zone: string) => number | null;
}

export type SnoozePreset = SnoozePresetId | SnoozeCustomPreset;

export interface SnoozeTimes {
  /** Wall time for Tomorrow, This weekend and Next week. Default "09:00". */
  morning?: string;
  /** Wall time for Later today when it is at least an hour away. Default "18:00". */
  evening?: string;
  /** After the evening time is too close, Later today is this many hours ahead, rounded up to the half hour. Default 3. */
  laterHours?: number;
  /** Later today is offered only before this wall time. Default "22:00". */
  lastLater?: string;
  /** Before this hour (0-12) the night still belongs to the day before: Tomorrow becomes This morning. Default 5. */
  nightEnds?: number;
  /** Day the weekend starts, 0 Sunday … 6 Saturday. Default 6. */
  weekendDay?: number;
  /** Day the week starts, 0 Sunday … 6 Saturday. Default 1. */
  weekStartsOn?: number;
}

/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/snooze-picker-utils.ts @e12e427. Rewritten on the kit's zoned-time engine: wall dates are added as dates (never as 24-hour steps), every preset is resolved through `resolveWall`, so a time the clocks skip moves forward by the gap and a repeated time takes its first occurrence; late at night "Tomorrow" becomes "This morning"; a preset that is not in the future, or falls outside min/max, is marked instead of offered as if it worked; labels count calendar days in the zone. */

export const DEFAULT_SNOOZE_PRESETS: readonly SnoozePresetId[] = ["later-today", "tomorrow", "this-weekend", "next-week"];

export const DEFAULT_SNOOZE_TIMES: Required<SnoozeTimes> = { morning: "09:00", evening: "18:00", laterHours: 3, lastLater: "22:00", nightEnds: 5, weekendDay: 6, weekStartsOn: 1 };

export const SNOOZE_LABELS = {
  "later-today": "Later today",
  tomorrow: "Tomorrow",
  "this-morning": "This morning",
  "this-weekend": "This weekend",
  "next-week": "Next week",
};

/** How a wall time landed: once, on a time the clocks skipped (moved forward by the gap), or on a repeated hour (the first). */
export type WallFit = "exact" | "gap" | "repeat";

export interface ResolvedSnooze {
  id: string;
  label: string;
  /** The instant, ms. */
  at: number;
  /** The wall clock in the zone at `at`. */
  wall: Wall;
  fit: WallFit;
  /** Why it cannot be picked: before `min` or after `max`. */
  blocked?: "early" | "late";
}

const MINUTE = 60_000;

/** "HH:mm" → [hour, minute], clamped; anything unreadable is the fallback. */
export function readClock(text: string | undefined, fallback: string): [number, number] {
  const m = /^(\d{1,2}):(\d{2})$/.exec((text ?? "").trim()) ?? /^(\d{1,2}):(\d{2})$/.exec(fallback)!;
  return [Math.min(23, Math.max(0, +m[1]!)), Math.min(59, Math.max(0, +m[2]!))];
}

/** The instant a wall date and clock time name in `zone`, and how it fit (see WallFit). */
export function instantOf(date: Pick<Wall, "year" | "month" | "day">, hour: number, minute: number, zone: string): { at: number; fit: WallFit } {
  const r = resolveWall({ ...date, hour, minute, second: 0 }, zone);
  if (r.kind === "gap") return { at: r.shifted, fit: "gap" };
  return { at: r.at, fit: r.kind === "ambiguous" ? "repeat" : "exact" };
}

/**
 * The presets for a reader at `now` in `zone`, in order, without duplicates (the first label wins when two land on
 * the same instant) and without any that are not strictly in the future.
 */
export function resolveSnoozes(presets: readonly SnoozePreset[], now: number, zone: string, options: { times?: SnoozeTimes; min?: number; max?: number } = {}): ResolvedSnooze[] {
  const t = { ...DEFAULT_SNOOZE_TIMES, ...options.times };
  const nowWall = wallAt(now, zone);
  const today = { year: nowWall.year, month: nowWall.month, day: nowWall.day };
  const night = nowWall.hour < Math.min(12, Math.max(0, Math.floor(t.nightEnds) || 0));
  const [mh, mm] = readClock(t.morning, DEFAULT_SNOOZE_TIMES.morning);
  const [eh, em] = readClock(t.evening, DEFAULT_SNOOZE_TIMES.evening);
  const [lh, lm] = readClock(t.lastLater, DEFAULT_SNOOZE_TIMES.lastLater);
  const weekendDay = ((Math.floor(t.weekendDay) % 7) + 7) % 7;
  const weekStart = ((Math.floor(t.weekStartsOn) % 7) + 7) % 7;
  const nowMinutes = nowWall.hour * 60 + nowWall.minute;
  // The reader's day: until the night ends, still the date before (Sunday 01:00 is "Sunday night", next week is today).
  const day = night ? addDays(today, -1) : today;
  const wd = weekdayOf(day.year, day.month, day.day);

  const make = (id: string, label: string, date: Pick<Wall, "year" | "month" | "day">, hour: number, minute: number) => ({ id, label, ...instantOf(date, hour, minute, zone) });

  const one = (preset: SnoozePreset): { id: string; label: string; at: number; fit: WallFit } | null => {
    if (typeof preset === "object") {
      const at = preset.resolve(now, zone);
      return at === null || !Number.isFinite(at) ? null : { id: preset.id, label: preset.label, at, fit: "exact" };
    }
    switch (preset) {
      case "later-today": {
        // Not in the small hours: "later today" at 2 a.m. means after sleeping, which is This morning.
        if (night) return null;
        if (eh * 60 + em - nowMinutes >= 60) return make(preset, SNOOZE_LABELS[preset], today, eh, em);
        const target = nowMinutes + Math.max(1, t.laterHours) * 60;
        const rounded = Math.ceil(target / 30) * 30;
        if (rounded >= lh * 60 + lm || rounded >= 24 * 60) return null;
        return make(preset, SNOOZE_LABELS[preset], today, Math.floor(rounded / 60), rounded % 60);
      }
      case "tomorrow":
        // Between midnight and the end of the night, the reader's "tomorrow" is the morning of today's date.
        return night ? make("this-morning", SNOOZE_LABELS["this-morning"], today, mh, mm) : make(preset, SNOOZE_LABELS[preset], addDays(today, 1), mh, mm);
      case "this-weekend": {
        // Offered on weekdays only: on the weekend it is already "this weekend".
        const inWeekend = wd === weekendDay || wd === (weekendDay + 1) % 7;
        if (inWeekend) return null;
        return make(preset, SNOOZE_LABELS[preset], addDays(day, (weekendDay - wd + 7) % 7), mh, mm);
      }
      case "next-week": {
        const ahead = (weekStart - wd + 7) % 7 || 7;
        return make(preset, SNOOZE_LABELS[preset], addDays(day, ahead), mh, mm);
      }
      default:
        return null;
    }
  };

  const out: ResolvedSnooze[] = [];
  for (const preset of presets) {
    const r = one(preset);
    if (!r || r.at <= now || out.some((o) => Math.abs(o.at - r.at) < MINUTE)) continue;
    const blocked = options.min !== undefined && r.at < options.min ? "early" : options.max !== undefined && r.at > options.max ? "late" : undefined;
    out.push({ ...r, wall: wallAt(r.at, zone), ...(blocked ? { blocked } : {}) });
  }
  return out;
}

/** What is wrong with a picked date and time, if anything: not after `now`, or outside min/max. */
export function snoozeProblem(at: number, now: number, min?: number, max?: number): "past" | "early" | "late" | null {
  if (at <= now) return "past";
  if (min !== undefined && at < min) return "early";
  if (max !== undefined && at > max) return "late";
  return null;
}

/**
 * When `at` is, as the reader in `zone` would say it relative to `now`: "Today 18:00", "Tomorrow · Tue 09:00",
 * "Sat 09:00" within the week, else "Mon, Jan 4 · 09:00". Days are calendar days in the zone.
 */
export function snoozeWhen(at: number, now: number, zone: string, options: { locale?: string; twelve?: boolean; today?: string; tomorrow?: string } = {}): string {
  const { locale, twelve = false } = options;
  const time = dateText(zonedFormat(zone, { hour: twelve ? "numeric" : "2-digit", minute: "2-digit", hourCycle: twelve ? "h12" : "h23" }, locale), at);
  const from = wallAt(now, zone);
  const to = wallAt(at, zone);
  // Calendar dates only: 23:30 to 00:30 is tomorrow, though an hour apart.
  const days = daysBetween({ year: from.year, month: from.month, day: from.day }, { year: to.year, month: to.month, day: to.day });
  const day = (o: Intl.DateTimeFormatOptions) => dateText(zonedFormat(zone, o, locale), at);
  if (days === 0) return `${options.today ?? "Today"} ${time}`;
  if (days === 1) return `${options.tomorrow ?? "Tomorrow"} · ${day({ weekday: "short" })} ${time}`;
  if (days > 1 && days < 7) return `${day({ weekday: "short" })} ${time}`;
  return `${day({ weekday: "short", month: "short", day: "numeric", ...(to.year !== from.year ? { year: "numeric" } : {}) })} · ${time}`;
}
