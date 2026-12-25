/* Chapters, transcript lines and bookmarks of an episode, as plain data. No React. */

export interface EpisodeChapter {
  title: string;
  /** Seconds from the start. */
  start: number;
}

export interface EpisodeLine {
  /** Seconds from the start. */
  start: number;
  text: string;
  speaker?: string;
}

/** Index of the last entry that has started at `t`, or -1 before the first. The list is in time order. */
export function indexAt(list: readonly { start: number }[], t: number): number {
  let lo = 0;
  let hi = list.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    // A seek to exactly 14 may read back as 13.9999.
    if ((list[mid]?.start ?? Infinity) <= t + 0.02) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** In time order, without the entries that start at or after the end. */
export function inOrder<T extends { start: number }>(list: readonly T[], duration: number): T[] {
  return list.filter((x) => x.start >= 0 && (duration <= 0 || x.start < duration)).sort((a, b) => a.start - b.start);
}

/** "1:12:00", "4:05". */
export function clock(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

/** Elapsed and remaining as shown: they always add up to the length shown. */
export function clocks(time: number, duration: number): { elapsed: string; left: string } {
  const all = Math.round(duration);
  const at = Math.min(all, Math.floor(time + 0.02));
  return { elapsed: clock(at), left: clock(all - at) };
}

/** "45 sec", "12 min", "1 hr 5 min": how long a chapter runs. */
export function lengthText(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s} sec`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`;
}

/** The same position for a screen reader: "1 hour 4 minutes 5 seconds". */
export function spoken(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const parts = ([[Math.floor(s / 3600), "hour"], [Math.floor((s % 3600) / 60), "minute"], [s % 60, "second"]] as const).filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`);
  return parts.join(" ") || "0 seconds";
}

/** 1 → "1×", 1.25 → "1.25×". */
export const rateText = (r: number) => `${Number(r.toFixed(2))}×`;
