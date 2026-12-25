/** "0:07", "12:40", "1:02:09". Unknown or negative time reads "0:00". */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/* Adapted from Tinkerers-Labs/mischief-ui (MIT, © 2026 Tinkerers Labs) registry/default/video-player/video-player.tsx @7156b86. */

/** "1 minute 5 seconds" for screen readers, where "1:05" reads badly. */
export function spokenTime(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  const parts = [h && part(h, "hour"), m && part(m, "minute"), (s || (!h && !m)) && part(s, "second")].filter(Boolean);
  return parts.join(" ");
}

/** End of the buffered range that contains `time`, so the bar shows how far playback can go without waiting. */
export function bufferedEnd(ranges: TimeRanges | undefined, time: number): number {
  if (!ranges) return 0;
  for (let i = 0; i < ranges.length; i++) {
    if (ranges.start(i) <= time + 0.25 && time <= ranges.end(i)) return ranges.end(i);
  }
  return 0;
}

/** The next rate in the list after `rate` (wraps), for a button that cycles through speeds. */
export function nextRate(rates: readonly number[], rate: number): number {
  if (!rates.length) return 1;
  const i = rates.indexOf(rate);
  return rates[(i + 1) % rates.length] ?? 1;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
