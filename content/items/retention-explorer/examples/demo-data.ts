import type { RetentionCohort, RetentionSegment } from "@/components/ui/some-uiux/retention-explorer/retention-explorer";

/** A deterministic generator, so the server and the browser draw the same cohorts. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LABELS = ["Dec '25", "Jan '26", "Feb '26", "Mar '26", "Apr '26", "May '26", "Jun '26", "Jul '26", "Aug '26", "Sep '26", "Oct '26", "Nov '26"];

/** Retention that decays towards a floor, a little better for every newer cohort (onboarding improved over the year). */
function plan(seed: number, size: [number, number], start: number, floor: number, tau: number): RetentionCohort[] {
  const rnd = seeded(seed);
  return LABELS.map((label, i) => {
    const n = Math.round(size[0] + rnd() * (size[1] - size[0]));
    const lift = i * 0.004;
    const retained = Array.from({ length: LABELS.length - i }, (_, m) => {
      const r = Math.min(0.98, floor + lift + (start + lift - floor) * Math.exp(-m / tau)) * (1 + (rnd() - 0.5) * 0.06);
      return Math.round(n * r);
    });
    return { label, size: n, retained };
  });
}

const starter = plan(3, [380, 540], 0.61, 0.21, 2.6);
const team = plan(5, [150, 240], 0.79, 0.43, 3.4);
const business = plan(8, [28, 56], 0.9, 0.62, 4.2);

const sum = (parts: RetentionCohort[][]): RetentionCohort[] =>
  LABELS.map((label, i) => ({ label, size: parts.reduce((s, p) => s + p[i]!.size, 0), retained: parts[0]![i]!.retained.map((_, m) => parts.reduce((s, p) => s + (p[i]!.retained[m] ?? 0), 0)) }));

export const SEGMENTS: RetentionSegment[] = [
  { id: "all", label: "All plans", cohorts: sum([starter, team, business]) },
  { id: "starter", label: "Starter", cohorts: starter },
  { id: "team", label: "Team", cohorts: team },
  { id: "business", label: "Business", cohorts: business },
];
