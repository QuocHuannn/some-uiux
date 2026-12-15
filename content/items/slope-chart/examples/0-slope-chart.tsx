"use client";

import { useState } from "react";
import { SlopeChart, type SlopeItem } from "@/components/ui/some-uiux/slope-chart/slope-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Slope chart";

const REGIONS: Record<string, SlopeItem[]> = {
  americas: [
    { key: "direct", label: "Direct", start: 3.9, end: 3.7 },
    { key: "organic", label: "Organic search", start: 3.4, end: 3.6 },
    { key: "email", label: "Email", start: 3.1, end: 4.6 },
    { key: "paid-search", label: "Paid search", start: 2.8, end: 2.5 },
    { key: "referral", label: "Referral", start: 2.6, end: 3.2 },
    { key: "paid-social", label: "Paid social", start: 1.9, end: 1.3 },
  ],
  europe: [
    { key: "direct", label: "Direct", start: 4.2, end: 4.4 },
    { key: "organic", label: "Organic search", start: 3.0, end: 2.7 },
    { key: "email", label: "Email", start: 2.4, end: 3.5 },
    { key: "paid-search", label: "Paid search", start: 3.3, end: 3.4 },
    { key: "referral", label: "Referral", start: 2.1, end: 1.9 },
    { key: "paid-social", label: "Paid social", start: 1.5, end: 2.2 },
  ],
  apac: [
    { key: "direct", label: "Direct", start: 2.9, end: 2.6 },
    { key: "organic", label: "Organic search", start: 3.8, end: 4.1 },
    { key: "email", label: "Email", start: 1.8, end: 2.9 },
    { key: "paid-search", label: "Paid search", start: 2.2, end: 2.0 },
    { key: "referral", label: "Referral", start: 3.1, end: 3.3 },
    { key: "paid-social", label: "Paid social", start: 2.5, end: 1.6 },
  ],
};
const OPTIONS = [
  { value: "americas", label: "Americas" },
  { value: "europe", label: "Europe" },
  { value: "apac", label: "Asia Pacific" },
];
const pct = (v: number) => `${v.toFixed(1)}%`;
const pts = (v: number) => `${v >= 0 ? "+" : "\u2212"}${Math.abs(v).toFixed(1)} pts`;

export default function SlopeChartExample() {
  const [region, setRegion] = useState("americas");
  return (
    <>
      <SlopeChart data={REGIONS[region]!} label="Conversion by channel" startLabel="Q1" endLabel="Q2" format={pct} formatChange={pts} highlightKey="email" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Region">
            <SegmentedControl aria-label="Region" size="sm" value={region} onValueChange={setRegion} options={OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
