import type { ChartDatum, ChartSeries } from "@/components/ui/some-uiux/chart/chart";
import type { AreaTrendPeriod } from "@/components/ui/some-uiux/blocks/analytics/area-trend-card";

export const SERIES: ChartSeries[] = [
  { key: "review", label: "Review", color: "oklch(0.585 0.2 277)" },
  { key: "triage", label: "Triage", color: "oklch(0.66 0.15 160)" },
  { key: "release", label: "Release", color: "oklch(0.74 0.15 75)" },
];

export const PERIODS: AreaTrendPeriod[] = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "quarter", label: "This quarter" },
];

const WEEK: ChartDatum[] = [
  { day: "Mon", review: 134, triage: 97, release: 33 },
  { day: "Tue", review: 138, triage: 82, release: 31 },
  { day: "Wed", review: 143, triage: 83, release: 30 },
  { day: "Thu", review: 160, triage: 68, release: 21 },
  { day: "Fri", review: 135, triage: 45, release: 31 },
  { day: "Sat", review: 52, triage: 28, release: 14 },
  { day: "Sun", review: 54, triage: 33, release: 13 },
];

const MONTH: ChartDatum[] = [
  { day: "Wk 1", review: 742, triage: 401, release: 152 },
  { day: "Wk 2", review: 798, triage: 452, release: 168 },
  { day: "Wk 3", review: 771, triage: 418, release: 181 },
  { day: "Wk 4", review: 816, triage: 436, release: 173 },
];

const QUARTER: ChartDatum[] = [
  { day: "Sep", review: 2980, triage: 1702, release: 610 },
  { day: "Oct", review: 3124, triage: 1688, release: 655 },
  { day: "Nov", review: 3290, triage: 1771, release: 704 },
];

export const DATA: Record<string, { data: ChartDatum[]; delta: number }> = {
  week: { data: WEEK, delta: 0.082 },
  month: { data: MONTH, delta: 0.054 },
  quarter: { data: QUARTER, delta: 0.117 },
};
