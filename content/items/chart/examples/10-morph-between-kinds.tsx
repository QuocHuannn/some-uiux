"use client";

import { useState } from "react";
import { ChartMorph, type MorphKind } from "@/components/ui/some-uiux/chart-morph";
import { ChartArea, ChartLine, ChartNoAxesColumn } from "lucide-react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Morph between kinds";

const METRICS = {
  Runs: [
    { day: "Nov 10", Production: 410, Staging: 190 },
    { day: "Nov 11", Production: 470, Staging: 205 },
    { day: "Nov 12", Production: 430, Staging: 240 },
    { day: "Nov 13", Production: 520, Staging: 230 },
    { day: "Nov 14", Production: 590, Staging: 265 },
    { day: "Nov 15", Production: 300, Staging: 95 },
    { day: "Nov 16", Production: 275, Staging: 82 },
  ],
  Tokens: [
    { day: "Nov 10", Production: 120, Staging: 40 },
    { day: "Nov 11", Production: 150, Staging: 55 },
    { day: "Nov 12", Production: 140, Staging: 60 },
    { day: "Nov 13", Production: 170, Staging: 52 },
    { day: "Nov 14", Production: 200, Staging: 70 },
    { day: "Nov 15", Production: 110, Staging: 30 },
    { day: "Nov 16", Production: 95, Staging: 25 },
  ],
  Spend: [
    { day: "Nov 10", Production: 42, Staging: 12 },
    { day: "Nov 11", Production: 48, Staging: 14 },
    { day: "Nov 12", Production: 45, Staging: 16 },
    { day: "Nov 13", Production: 55, Staging: 15 },
    { day: "Nov 14", Production: 62, Staging: 18 },
    { day: "Nov 15", Production: 31, Staging: 8 },
    { day: "Nov 16", Production: 28, Staging: 7 },
  ],
};
type Metric = keyof typeof METRICS;
const series = [
  { key: "Production", label: "Production" },
  { key: "Staging", label: "Staging" },
];
const KINDS = [
  { value: "bar", label: "Bars", icon: <ChartNoAxesColumn aria-hidden /> },
  { value: "line", label: "Line", icon: <ChartLine aria-hidden /> },
  { value: "area", label: "Area", icon: <ChartArea aria-hidden /> },
];
const MEASURES = (Object.keys(METRICS) as Metric[]).map((m) => ({ value: m, label: m }));

export default function MorphBetweenKinds() {
  const [metric, setMetric] = useState<Metric>("Runs");
  const [kind, setKind] = useState<MorphKind>("bar");
  return (
    <div className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl aria-label="Measure" size="sm" value={metric} onValueChange={(v) => setMetric(v as Metric)} options={MEASURES} />
        <SegmentedControl aria-label="Kind" size="sm" value={kind} onValueChange={(v) => setKind(v as MorphKind)} options={KINDS} />
      </div>
      <ChartMorph kind={kind} data={METRICS[metric]} x="day" series={series} label={`${metric} by environment`} />
    </div>
  );
}
