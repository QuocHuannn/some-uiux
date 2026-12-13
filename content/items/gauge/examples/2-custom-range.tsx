"use client";

import { Gauge } from "@/components/ui/some-uiux/gauge/gauge";

export const title = "Any range, your own text";

const k = (n: number) => `${Math.round(n / 1000)}k`;

export default function CustomRangeExample() {
  return (
    <div className="flex w-full flex-col items-center gap-8 py-6">
      <Gauge
        value={96_000}
        max={128_000}
        variant="circle"
        size="lg"
        format={(v) => k(v)}
        caption="of 128k tokens"
        thresholds={[
          { from: 0, tone: "accent", label: "Room left" },
          { from: 112_000, tone: "warning", label: "Nearly full" },
        ]}
        label="Context window"
      />
      <div className="flex flex-wrap items-end justify-center gap-6">
        <Gauge value={3.4} min={0} max={5} size="sm" format={(v) => v.toFixed(1)} label="Rating" />
        <Gauge value={182} min={0} max={400} size="sm" variant="circle" format={(v) => `${v}ms`} label="p95 latency" tone="info" />
        <Gauge value={-4} min={-20} max={20} size="sm" format={(v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}°`} label="Drift" />
      </div>
    </div>
  );
}
