/** Weekly support tickets by topic for the streamgraph examples. Deterministic: smooth waves plus a fixed wobble, no randomness. */
import type { StreamgraphDatum, StreamgraphSeries } from "@/components/ui/some-uiux/streamgraph/streamgraph";

export const TOPICS: StreamgraphSeries[] = [
  { key: "bugs", label: "Bugs" },
  { key: "billing", label: "Billing" },
  { key: "onboarding", label: "Onboarding" },
  { key: "integrations", label: "Integrations" },
  { key: "account", label: "Account access" },
  { key: "other", label: "Other" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** A repeatable wobble in -1..1 for week `i` of topic `k`. */
const wobble = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + Math.sin(i * 3.1 + k) * 0.5;

const SHAPE: Record<string, (t: number, i: number) => number> = {
  bugs: (t) => 120 + 60 * Math.sin(t * 6.2) + 150 * Math.exp(-((t - 0.67) ** 2) / 0.0015),
  billing: (t) => 70 + 40 * Math.sin(t * 12.4 + 1) + 30 * t,
  onboarding: (t) => 50 + 90 * Math.exp(-((t - 0.35) ** 2) / 0.01) + 20 * Math.cos(t * 9),
  integrations: (t) => 30 + 70 * t + 25 * Math.sin(t * 15),
  account: (t) => 45 + 25 * Math.cos(t * 7 + 2),
  other: (t) => 28 + 12 * Math.sin(t * 20),
};

/** `weeks` weeks ending on the week of Dec 7, 2026. */
export function weeksOf(weeks: number): StreamgraphDatum[] {
  const end = Date.UTC(2026, 11, 7);
  return Array.from({ length: weeks }, (_, i) => {
    const t0 = end - (weeks - 1 - i) * 7 * 86_400_000;
    const d = new Date(t0);
    const prev = new Date(t0 - 7 * 86_400_000);
    const month = MONTHS[d.getUTCMonth()]!;
    const t = (52 - weeks + i) / 51;
    return {
      key: d.toISOString().slice(0, 10),
      label: `Week of ${month} ${d.getUTCDate()}`,
      axisLabel: prev.getUTCMonth() !== d.getUTCMonth() ? month : undefined,
      values: Object.fromEntries(TOPICS.map((s, k) => [s.key, Math.max(4, Math.round(SHAPE[s.key]!(t, i) + 14 * wobble(i, k)))])),
    };
  });
}
