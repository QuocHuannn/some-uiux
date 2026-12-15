"use client";

import { useEffect, useState } from "react";
import { MetricTicker, type TickerMetric } from "@/components/ui/some-uiux/metric-ticker/metric-ticker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Metric Ticker";

interface Seed {
  metric: TickerMetric;
  /** Largest step per update, in the metric's own units. */
  step: number;
  min: number;
  max: number;
  /** Round to this many decimals (percent metrics are fractions). */
  digits: number;
}

const SEEDS: Seed[] = [
  { metric: { id: "drivers", label: "Couriers on shift", value: 418 }, step: 9, min: 300, max: 560, digits: 0 },
  { metric: { id: "pickup", label: "Avg pickup", value: 7.4, format: { style: "unit", unit: "minute", unitDisplay: "short", maximumFractionDigits: 1 }, delta: "absolute", positive: "down", caption: "Rolling half hour" }, step: 0.5, min: 4, max: 14, digits: 1 },
  { metric: { id: "late", label: "Late drops", value: 0.063, format: { style: "percent", maximumFractionDigits: 1 }, delta: "absolute", positive: "down" }, step: 0.004, min: 0.02, max: 0.12, digits: 3 },
  { metric: { id: "deliveries", label: "Deliveries", value: 2731 }, step: 18, min: 2500, max: 7000, digits: 0 },
  { metric: { id: "tips", label: "Tips today", value: 9640, format: { style: "currency", currency: "USD", maximumFractionDigits: 0 } }, step: 70, min: 9000, max: 14000, digits: 0 },
  { metric: { id: "fuel", label: "Fuel per drop", value: 1.86, format: { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }, positive: "down" }, step: 0.05, min: 1.4, max: 2.4, digits: 2 },
  { metric: { id: "waiting", label: "Orders waiting", value: 54, positive: "down", delta: "absolute" }, step: 7, min: 0, max: 140, digits: 0 },
  { metric: { id: "stars", label: "Rider stars", value: 4.71, format: { maximumFractionDigits: 2, minimumFractionDigits: 2 }, delta: "absolute", caption: "Ratings left since noon" }, step: 0.02, min: 4.3, max: 4.95, digits: 2 },
];

const LONG_LABELS: Record<string, string> = {
  drivers: "Couriers logged in and accepting jobs",
  pickup: "Minutes from restaurant ready to collected",
  late: "Drops more than ten minutes past the promise",
  deliveries: "Orders handed over since the shift began",
};

export default function MetricTickerExample() {
  const [live, setLive] = useState("on");
  const [count, setCount] = useState("4");
  const [overflow, setOverflow] = useState<"marquee" | "scroll">("marquee");
  const [labels, setLabels] = useState("short");
  const [values, setValues] = useState(() => Object.fromEntries(SEEDS.map((s) => [s.metric.id, s.metric.value])));

  // A fake stream: every 1.6s one or two metrics move. Nothing runs while paused or in a hidden tab.
  useEffect(() => {
    if (live !== "on") return;
    const id = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setValues((prev) => {
        const next = { ...prev };
        const picks = new Set([Math.floor(Math.random() * SEEDS.length), Math.floor(Math.random() * SEEDS.length)]);
        for (const i of picks) {
          const s = SEEDS[i]!;
          const raw = (next[s.metric.id] ?? s.metric.value) + (Math.random() - 0.45) * 2 * s.step;
          next[s.metric.id] = Number(Math.min(s.max, Math.max(s.min, raw)).toFixed(s.digits));
        }
        return next;
      });
    }, 1600);
    return () => clearInterval(id);
  }, [live]);

  const n = count === "none" ? 0 : Number(count);
  const metrics = SEEDS.slice(0, n).map((s) => ({ ...s.metric, value: values[s.metric.id] ?? s.metric.value, label: labels === "long" ? (LONG_LABELS[s.metric.id] ?? s.metric.label) : s.metric.label }));

  return (
    <>
      <div className="mx-auto w-full max-w-[680px] p-4 pb-60 sm:p-6 sm:pb-60">
        <h3 className="mb-2 text-[14px] font-semibold tracking-[-0.01em]">Riverside dispatch</h3>
        <MetricTicker metrics={metrics} overflow={overflow} label="Riverside dispatch" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stream">
            <SegmentedControl aria-label="Stream" size="sm" value={live} onValueChange={setLive} options={[{ value: "on", label: "Live" }, { value: "off", label: "Paused" }]} />
          </PanelRow>
          <PanelRow label="Metrics">
            <SegmentedControl aria-label="Metrics" size="sm" value={count} onValueChange={setCount} options={[{ value: "4", label: "4" }, { value: "8", label: "8" }, { value: "1", label: "1" }, { value: "none", label: "None" }]} />
          </PanelRow>
          <PanelRow label="Overflow">
            <SegmentedControl aria-label="Overflow" size="sm" value={overflow} onValueChange={(v) => setOverflow(v as "marquee" | "scroll")} options={[{ value: "marquee", label: "Marquee" }, { value: "scroll", label: "Scroll" }]} />
          </PanelRow>
          <PanelRow label="Labels">
            <SegmentedControl aria-label="Labels" size="sm" value={labels} onValueChange={setLabels} options={[{ value: "short", label: "Short" }, { value: "long", label: "Long" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
