"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LiveMetrics, type LiveMetricsData } from "@/components/ui/some-uiux/live-metrics/live-metrics";

export const title = "Live Metrics";

const RUNS = [436, 440, 441, 472, 445, 414, 435, 422, 418, 470, 482, 475, 504, 485, 450, 465, 462, 457, 501, 520, 515, 534, 521, 491, 497, 496, 499, 534, 553, 558, 569, 552, 532, 533, 526, 540];
const P95 = [903, 903, 898, 937, 893, 843, 867, 843, 831, 901, 911, 896, 932, 899, 843, 950, 921, 895, 943, 954, 935, 952, 920, 868, 869, 858, 853, 899, 916, 915, 927, 895, 859, 856, 840, 852];
const time = (i: number) => {
  const m = 9 * 60 + 30 + i * 2;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const ROWS = RUNS.map((runs, i) => ({ t: time(i), runs, p95: P95[i]! }));

const DAILY = [13500, 13620, 13570, 13800, 13900, 13700, 13400, 13500, 13480, 13210, 13211, 13544, 13679, 13649];
const EVALS = [91.0, 91.7, 91.5, 91.6, 91.9, 91.4, 90.8, 91.1, 91.0, 90.8, 91.5, 92.1, 92.0, 92.3];
const SPEND = [2800, 2700, 2800, 2900, 2800, 2700, 2760, 2760, 2640, 2610, 2709, 2700, 2681, 2818];

const WEEKS = ["Sep 22", "Sep 29", "Oct 6", "Oct 13", "Oct 20", "Oct 27", "Nov 3", "Nov 10"];
/** A coloured letter tile standing in for a product logo (the demo tools are invented). */
const Mark = ({ letter, bg }: { letter: string; bg: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 flex-none">
    <rect width="24" height="24" rx="6" fill={bg} />
    <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff" fontFamily="inherit">{letter}</text>
  </svg>
);

const MARKS: Record<string, ReactNode> = {
  forge: <Mark letter="F" bg="#1f2937" />,
  huddle: <Mark letter="H" bg="#7c3aed" />,
  pagebook: <Mark letter="P" bg="#334155" />,
  maindb: <Mark letter="M" bg="#0f766e" />,
};

const TOOLS = [
  { key: "forge", label: "Forge", values: [310, 340, 365, 352, 398, 420, 441, 464] },
  { key: "huddle", label: "Huddle", values: [250, 262, 241, 270, 288, 281, 304, 310] },
  { key: "pagebook", label: "Pagebook", values: [140, 152, 171, 166, 190, 204, 198, 216] },
  { key: "maindb", label: "Main DB", values: [90, 84, 101, 118, 112, 131, 146, 147] },
];

/** The current week keeps counting: the last point of each tool moves a little on every tick. */
const LAST: Record<string, number[]> = {
  forge: [460, 462, 464, 464, 449, 444, 452, 454],
  huddle: [324, 313, 310, 305, 300, 313, 321, 318],
  pagebook: [217, 210, 216, 217, 225, 235, 225, 216],
  maindb: [126, 138, 147, 145, 131, 140, 126, 139],
};

const CHART_VARS = {
  "--chart-1": "oklch(0.585 0.2 277)",
  "--chart-3": "oklch(0.66 0.14 160)",
  "--chart-4": "oklch(0.74 0.15 75)",
  "--chart-5": "oklch(0.62 0.19 20)",
} as React.CSSProperties;

export default function LiveMetricsExample() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => s + 1), 2500);
    return () => clearInterval(id);
  }, []);

  const data = useMemo<LiveMetricsData>(() => {
    const rows = 30 + (step % 7);
    const n = 11 + (step % 4);
    return {
      throughput: { rows: ROWS.slice(0, rows), slots: 36, marker: { t: "10:00", label: "10:00 UTC · deploy agent v812", detail: "agent v812 rolled out to 100% of traffic at 10:00 UTC. p95 latency rose by about 90 ms, then settled." } },
      daily: { values: DAILY.slice(0, n), slots: 14, labels: ["5 Nov", "12 Nov"] },
      tools: {
        weeks: WEEKS,
        series: TOOLS.map((t) => ({ ...t, icon: MARKS[t.key], values: [...t.values.slice(0, -1), LAST[t.key]![step % 8]!] })),
      },
      evals: { values: EVALS.slice(0, n), slots: 14 },
      spend: { values: SPEND.slice(0, n), slots: 14 },
    };
  }, [step]);

  return (
    <div className="w-full p-2 sm:p-6" style={CHART_VARS}>
      <LiveMetrics data={data} />
    </div>
  );
}
