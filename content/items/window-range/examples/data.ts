/** Made-up series for the Window Range examples: deterministic, so the server and the browser draw the same chart. */

/** A stable 0..1 hash of an index. */
const noise = (i: number, seed: number) => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export const DAY = 86_400_000;
/** Day 0 of the daily series: 1 April 2026 (UTC). */
export const FIRST_DAY = Date.UTC(2026, 3, 1);

/**
 * Daily readings of an office building's meters over `days` days: weekends run on a skeleton load, the summer cooling
 * season (from `coolFrom`) adds a heat wave bump that fades, and every day gets some noise.
 */
export function meter(days: number, { base, drift, coolFrom, cooling, seed }: { base: number; drift: number; coolFrom: number; cooling: number; seed: number }) {
  return Array.from({ length: days }, (_, i) => {
    const weekday = new Date(FIRST_DAY + i * DAY).getUTCDay();
    const occupancy = weekday === 0 || weekday === 6 ? 0.55 : 1;
    const heat = i >= coolFrom ? cooling * (0.6 + 0.4 * Math.sin((i - coolFrom) / 9)) : 0;
    return Math.round((base + drift * i + heat) * occupancy * (0.92 + 0.16 * noise(i, seed)));
  });
}

/** kWh per day. */
export const ELECTRICITY = meter(183, { base: 410, drift: 0.4, coolFrom: 80, cooling: 260, seed: 1 });
/** Litres per day. */
export const WATER = meter(183, { base: 5200, drift: -2, coolFrom: 80, cooling: 1900, seed: 2 });

/** Hourly request rates over three weeks: a daily wave and a busier second week. */
export const REQUESTS = Array.from({ length: 21 * 24 }, (_, h) => {
  const hour = h % 24;
  const wave = 0.55 + 0.45 * Math.sin(((hour - 8) / 24) * Math.PI * 2);
  const week = h >= 7 * 24 && h < 14 * 24 ? 1.35 : 1;
  return Math.round(400 * wave * week * (0.85 + 0.3 * noise(h, 3)));
});

/** Weekly revenue over a year, in dollars. */
export const REVENUE = Array.from({ length: 52 }, (_, w) => Math.round(18_000 + w * 260 + 2400 * Math.sin(w / 4.2) + 1800 * noise(w, 4)));

/** Six monthly points: the smallest series that still reads as a chart. */
export const MONTHLY = [42, 47, 45, 58, 61, 66];

const UTC = { timeZone: "UTC" } as const;
export const dayFormat = new Intl.DateTimeFormat("en-GB", { ...UTC, day: "numeric", month: "short" });

/** Every fourth Monday of the daily series as a calendar-week caption ("W15", "W19", ...). 1 April 2026 falls in week 14. */
export function weekTicks(days: number) {
  const out: { value: number; label: string }[] = [];
  for (let i = 0, week = 14; i < days; i++) {
    if (new Date(FIRST_DAY + i * DAY).getUTCDay() !== 1) continue;
    week++;
    if ((week - 15) % 4 === 0) out.push({ value: i, label: `W${week}` });
  }
  return out;
}
