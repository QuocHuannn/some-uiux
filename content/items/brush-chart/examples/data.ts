/** Two years of daily active users with a weekly rhythm, slow growth and a few releases. Deterministic, no randomness. */
import type { BrushChartAnnotation, BrushChartDatum } from "@/components/ui/some-uiux/brush-chart/brush-chart";

export const DAY = 86_400_000;
export const END = Date.UTC(2026, 11, 13);
const DAYS = 730;
const START = END - (DAYS - 1) * DAY;

const RELEASES = [
  { at: 120, label: "Teams", description: "Shared workspaces for teams went live." },
  { at: 300, label: "v2 launch", description: "The rebuilt editor shipped to everyone." },
  { at: 455, label: "Mobile app", description: "First release of the phone app." },
  { at: 610, label: "Pricing change", description: "A free tier replaced the trial." },
  { at: 700, label: "Agents beta", description: "Background agents opened to all workspaces." },
];

export const USERS: BrushChartDatum[] = Array.from({ length: DAYS }, (_, i) => {
  const t = START + i * DAY;
  const weekday = new Date(t).getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
  const growth = 9_000 + i * 9.5 + RELEASES.reduce((s, r) => s + (i >= r.at ? 650 * (1 - Math.exp(-(i - r.at) / 18)) : 0), 0);
  const wobble = Math.sin(i * 12.9898) * 0.04 + Math.sin(i / 9) * 0.03;
  return { date: t, value: Math.round(growth * weekend * (1 + wobble)) };
});

export const RELEASE_NOTES: BrushChartAnnotation[] = RELEASES.map((r) => ({ date: START + r.at * DAY, label: r.label, description: r.description }));
