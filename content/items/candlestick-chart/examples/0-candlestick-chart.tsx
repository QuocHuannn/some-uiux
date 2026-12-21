"use client";

import { useState } from "react";
import { CandlestickChart } from "@/components/ui/some-uiux/candlestick-chart/candlestick-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { DAILY, HOURLY } from "./data";

export const title = "Candlestick Chart";

const price = (v: number) => `$${v.toFixed(0)}`;
const exact = (v: number) => `$${v.toFixed(2)}`;
const mwh = (v: number) => `${v.toLocaleString("en-US")} MWh`;

export default function CandlestickChartExample() {
  const [range, setRange] = useState("daily");
  const [average, setAverage] = useState("5");
  return (
    <>
      <CandlestickChart
        data={range === "daily" ? DAILY : HOURLY}
        label={range === "daily" ? "Wholesale power price per MWh, daily" : "Wholesale power price per MWh, hourly"}
        format={range === "daily" ? price : exact}
        formatVolume={mwh}
        average={Number(average)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Period">
            <SegmentedControl
              aria-label="Period"
              size="sm"
              value={range}
              onValueChange={setRange}
              options={[
                { value: "daily", label: "Four weeks" },
                { value: "hourly", label: "One day" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Average">
            <SegmentedControl
              aria-label="Average"
              size="sm"
              value={average}
              onValueChange={setAverage}
              options={[
                { value: "0", label: "Off" },
                { value: "3", label: "3 periods" },
                { value: "5", label: "5 periods" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
