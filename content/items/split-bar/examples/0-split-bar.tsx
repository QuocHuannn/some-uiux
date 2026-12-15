"use client";

import { useState } from "react";
import { SplitBar, type SplitSegment } from "@/components/ui/some-uiux/split-bar/split-bar";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Split Bar";

const PERIODS: Record<string, SplitSegment[]> = {
  week: [
    { id: "chat", label: "Live chat", value: 1_284 },
    { id: "email", label: "Email", value: 962 },
    { id: "form", label: "In-app form", value: 517 },
    { id: "phone", label: "Phone", value: 233 },
    { id: "forum", label: "Forum", value: 141 },
    { id: "misc", label: "Misc", value: 58 },
  ],
  month: [
    { id: "chat", label: "Live chat", value: 4_870 },
    { id: "email", label: "Email", value: 4_115 },
    { id: "form", label: "In-app form", value: 1_906 },
    { id: "phone", label: "Phone", value: 1_212 },
    { id: "forum", label: "Forum", value: 389 },
    { id: "misc", label: "Misc", value: 204 },
  ],
  quarter: [
    { id: "chat", label: "Live chat", value: 12_640 },
    { id: "email", label: "Email", value: 14_030 },
    { id: "form", label: "In-app form", value: 7_480 },
    { id: "phone", label: "Phone", value: 2_215 },
    { id: "forum", label: "Forum", value: 1_820 },
    { id: "misc", label: "Misc", value: 512 },
  ],
};

const MANY: SplitSegment[] = [
  { id: "a", label: "Billing", value: 27 },
  { id: "b", label: "Login trouble", value: 19 },
  { id: "c", label: "Feature request", value: 16 },
  { id: "d", label: "Bug report", value: 12 },
  { id: "e", label: "Data export", value: 9 },
  { id: "f", label: "Integrations", value: 8 },
  { id: "g", label: "Account deletion", value: 6 },
  { id: "h", label: "Misc", value: 3 },
];

const LONG: SplitSegment[] = [
  { id: "x", label: "Questions answered by the help center article before anyone replied", value: 61 },
  { id: "y", label: "Tickets that needed a second-line engineer to look at logs", value: 29 },
  { id: "z", label: "The rest", value: 10 },
];

export default function SplitBarExample() {
  const [period, setPeriod] = useState("week");
  const [data, setData] = useState("channels");
  const [legend, setLegend] = useState("on");
  const base = PERIODS[period]!;
  const segments = data === "many" ? MANY : data === "long" ? LONG : data === "one" ? base.slice(0, 1) : data === "empty" ? [] : base;

  return (
    <>
      <div className="mx-auto w-full max-w-[580px] p-4 sm:p-6">
        <Card>
          <CardContent className="pt-5">
            <SplitBar title="Support tickets by channel" description="Opened by customers, all plans" unit="tickets" segments={segments} legend={legend === "on"} />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Period">
            <SegmentedControl aria-label="Period" size="sm" value={period} onValueChange={setPeriod} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "quarter", label: "Quarter" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={setData}
              options={[{ value: "channels", label: "Channels" }, { value: "many", label: "Topics" }, { value: "long", label: "Long names" }, { value: "one", label: "One" }, { value: "empty", label: "Empty" }]}
            />
          </PanelRow>
          <PanelRow label="Legend">
            <SegmentedControl aria-label="Legend" size="sm" value={legend} onValueChange={setLegend} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
