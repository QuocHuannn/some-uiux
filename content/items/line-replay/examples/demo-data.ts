import type { ReplayMoment, ReplayPoint } from "@/components/ui/some-uiux/line-replay/line-replay";

/** A typical weekday for an invented note-taking app: quiet at night, a morning climb and an evening shoulder. */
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
  { id: "post", time: 7 * 60, title: "Launch post goes live", detail: "Blog, changelog and in-app banner", kind: "launch" },
  { id: "mail", time: 9 * 60 + 15, title: "Newsletter sent", detail: "84,000 subscribers", kind: "email" },
  { id: "news", time: 10 * 60 + 40, title: "Top of a developer news site", detail: "Stayed in the top three until early afternoon", kind: "press" },
  { id: "outage", time: 13 * 60 + 5, title: "Sign-up page errors", detail: "A database failover took 14 minutes", kind: "incident" },
  { id: "podcast", time: 15 * 60 + 30, title: "Podcast interview airs", detail: "Founders on building offline-first", kind: "press" },
  { id: "milestone", time: 20 * 60, title: "10,000th sign-up of the day", kind: "milestone" },
];

/** Every five minutes from midnight: 288 points. */
export const POINTS: ReplayPoint[] = Array.from({ length: 288 }, (_, i) => {
  const t = i * 5;
  const base = typical(t);
  let v = base;
  v += pulse(t, 7 * 60, 900, 25, 120);
  v += pulse(t, 9 * 60 + 15, 1400, 20, 70);
  v += pulse(t, 10 * 60 + 40, 3600, 45, 210);
  v += pulse(t, 15 * 60 + 30, 1100, 15, 90);
  v += pulse(t, 20 * 60, 500, 10, 60);
  if (t >= 13 * 60 + 10 && t < 13 * 60 + 25) v *= 0.52;
  v *= 1 + 0.035 * Math.sin(i * 1.9) * Math.cos(i * 0.7);
  return { time: t, value: Math.round(v), baseline: Math.round(base) };
});
