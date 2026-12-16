import type { SmallMultiplesPeriod, SmallMultiplesSeries } from "@/components/ui/some-uiux/small-multiples/small-multiples";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** December 2024 to November 2026: 24 months. */
export const PERIODS: SmallMultiplesPeriod[] = Array.from({ length: 24 }, (_, i) => {
  const m = (11 + i) % 12;
  const y = 2024 + Math.floor((11 + i) / 12);
  return { short: `${MONTHS[m]!.slice(0, 3)} ${y}`, long: `${MONTHS[m]} ${y}` };
});

/**
 * Monthly revenue of an invented developer platform, in dollars: a start level, a yearly growth rate, a seasonal swing
 * and a fixed wobble, so the shapes differ (steady climbers, a seasonal flat line, one that shrinks).
 */
function series(id: string, name: string, start: number, yearly: number, swing: number, phase: number, wobble: number): SmallMultiplesSeries {
  const values = PERIODS.map((_, i) => {
    const trend = start * (1 + yearly) ** (i / 12);
    const season = 1 + swing * Math.sin(((i + phase) / 12) * Math.PI * 2);
    const noise = 1 + wobble * Math.sin(i * 2.4 + phase * 1.7) * Math.cos(i * 0.9);
    return Math.round(trend * season * noise);
  });
  return { id, name, values };
}

export const SERIES: SmallMultiplesSeries[] = [
  series("databases", "Managed databases", 1_420_000, 0.21, 0.02, 2, 0.018),
  series("compute", "Serverless compute", 890_000, 0.34, 0.03, 5, 0.025),
  series("storage", "Object storage", 640_000, 0.03, 0.06, 1, 0.02),
  series("messaging", "Messaging", 412_000, 0.58, 0.02, 8, 0.03),
  series("search", "Search", 365_000, 0.12, 0.05, 3, 0.022),
  series("video", "Video streaming", 318_000, -0.14, 0.07, 6, 0.024),
  series("identity", "Identity", 255_000, 0.02, 0.08, 9, 0.02),
  series("edge", "Edge network", 198_000, 0.46, 0.04, 4, 0.035),
];

const usd = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v / 1e3)}k`);
export const formatValue = usd;
export const formatTick = (v: number) => (v >= 1e6 ? `$${Number((v / 1e6).toFixed(1))}M` : `$${Math.round(v / 1e3)}k`);
