"use client";

import { useState } from "react";
import { LatencyCdf, type LatencySeries } from "@/components/ui/some-uiux/latency-cdf/latency-cdf";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Latency CDF";

/** A small seeded generator, so the samples are the same on the server and in the browser. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Log-normal latencies around `median` ms, with a share of slow outliers (cold caches, retries). */
function samples(seed: number, count: number, median: number, spread: number, slowShare: number, slowFactor: number): number[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const z = Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
    const base = median * Math.exp(spread * z);
    return Math.round((r() < slowShare ? base * slowFactor * (1 + r()) : base) * 10) / 10;
  });
}

const RELEASE: LatencySeries[] = [
  { key: "v213", label: "v2.13", values: samples(7, 4000, 412, 0.42, 0.04, 3.2), color: "var(--chart-2)" },
  { key: "v214", label: "v2.14", values: samples(11, 4000, 338, 0.38, 0.02, 2.6), color: "var(--chart-1)" },
];
const MODELS: LatencySeries[] = [
  { key: "fast", label: "Fast v4", values: samples(3, 3000, 182, 0.35, 0.02, 2.4) },
  { key: "large", label: "Large v4", values: samples(5, 3000, 620, 0.4, 0.03, 2.8) },
  { key: "open", label: "Open 70B", values: samples(9, 3000, 455, 0.55, 0.06, 3.5) },
];

export default function LatencyCdfExample() {
  const [set, setSet] = useState("release");
  const [mode, setMode] = useState<"cdf" | "tail">("cdf");
  const [axis, setAxis] = useState("log");

  const release = set === "release";
  return (
    <>
      <div className="w-full max-w-[760px]">
        <Card>
          <CardHeader>
            <CardTitle>{release ? "Time to first token, before and after 2.14" : "Time to first token by model"}</CardTitle>
            <CardDescription>{release ? "4,000 sampled requests each, same traffic mix" : "3,000 sampled requests per model, last 24 hours"}</CardDescription>
          </CardHeader>
          <CardContent>
            <LatencyCdf
              key={set}
              label={release ? "Time to first token for v2.13 and v2.14" : "Time to first token per model, last 24 hours"}
              series={set === "empty" ? [] : release ? RELEASE : MODELS}
              mode={mode}
              logX={axis === "log"}
              slo={800}
              sloLabel="SLO"
              empty="No requests sampled in this window"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={set} onValueChange={setSet} options={[{ value: "release", label: "Release" }, { value: "models", label: "Models" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
          <PanelRow label="View">
            <SegmentedControl aria-label="View" size="sm" value={mode} onValueChange={(v) => setMode(v as "cdf" | "tail")} options={[{ value: "cdf", label: "CDF" }, { value: "tail", label: "Tail" }]} />
          </PanelRow>
          <PanelRow label="Axis">
            <SegmentedControl aria-label="Axis" size="sm" value={axis} onValueChange={setAxis} options={[{ value: "log", label: "Log" }, { value: "linear", label: "Linear" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
