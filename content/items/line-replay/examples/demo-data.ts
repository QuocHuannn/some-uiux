import type { ReplayMoment, ReplayPoint } from "@/components/ui/some-uiux/line-replay/line-replay";

/** An ordinary Friday for an invented ticketing site: quiet overnight, a lunchtime hump and an evening shoulder. */
const typical = (t: number) => {
  const h = t / 60;
  const day = Math.exp(-(((h - 13.5) / 4.6) ** 2));
  const evening = 0.35 * Math.exp(-(((h - 20.5) / 1.8) ** 2));
  return 180 + 1150 * (day + evening);
};

/** A rise that starts at `at` (minutes), peaks after `rise` minutes and fades with `decay`. */
const pulse = (t: number, at: number, height: number, rise: number, decay: number) => {
  if (t < at) return 0;
  const d = t - at;
  return d < rise ? height * (d / rise) : height * Math.exp(-(d - rise) / decay);
};

export const MOMENTS: ReplayMoment[] = [
  { id: "codes", time: 8 * 60, title: "Presale codes emailed", detail: "Fan club list, 52,000 members", kind: "email" },
  { id: "queue", time: 10 * 60, title: "Queue opens", detail: "Two arena dates, waiting room from 9:58", kind: "launch" },
  { id: "artist", time: 10 * 60 + 50, title: "Artist posts the link", detail: "Shared to 3.1M followers", kind: "press" },
  { id: "timeouts", time: 11 * 60 + 35, title: "Checkout timeouts", detail: "Card checks throttled by the payment provider for 11 minutes", kind: "incident" },
  { id: "third", time: 14 * 60, title: "Third date added", detail: "Announced on the venue's channels", kind: "press" },
  { id: "soldout", time: 18 * 60 + 30, title: "First two dates sell out", kind: "milestone" },
];

/** Every five minutes from midnight: 288 points. */
export const POINTS: ReplayPoint[] = Array.from({ length: 288 }, (_, i) => {
  const t = i * 5;
  const base = typical(t);
  let v = base;
  v += pulse(t, 8 * 60, 600, 20, 90);
  v += pulse(t, 10 * 60, 2600, 15, 160);
  v += pulse(t, 10 * 60 + 50, 2900, 30, 150);
  v += pulse(t, 14 * 60, 1500, 20, 110);
  v += pulse(t, 18 * 60 + 30, 1100, 15, 70);
  if (t >= 11 * 60 + 40 && t < 11 * 60 + 50) v *= 0.6;
  v *= 1 + 0.035 * Math.sin(i * 1.9) * Math.cos(i * 0.7);
  return { time: t, value: Math.round(v), baseline: Math.round(base) };
});
