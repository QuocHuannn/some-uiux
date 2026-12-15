"use client";

import { useState } from "react";
import { MetricTicker, type TickerMetric } from "@/components/ui/some-uiux/metric-ticker/metric-ticker";
import { buttonClass } from "@/components/ui/some-uiux/button";

export const title = "Status page";

const PICKS = [612, 598, 634, 641, 627, 655, 649, 662, 671, 658, 680, 694];
const DOCK = [11, 12, 10, 13, 12, 11, 14, 12, 11, 13, 12, 11];
const MISPICK = [0.011, 0.012, 0.01, 0.013, 0.011, 0.012, 0.01, 0.011, 0.009, 0.012, 0.011, 0.01];

export default function StatusPageExample() {
  const [picks, setPicks] = useState(PICKS);
  const [dock, setDock] = useState(DOCK);
  const [mis, setMis] = useState(MISPICK);
  const push = (set: (fn: (h: number[]) => number[]) => void, v: number) => set((h) => [...h.slice(1), v]);

  const metrics: TickerMetric[] = [
    { id: "picks", label: "Picks / hour", value: picks[picks.length - 1]!, history: picks, caption: "Past 12 intervals of 5 min" },
    { id: "dock", label: "Truck wait", value: dock[dock.length - 1]!, history: dock, format: { style: "unit", unit: "minute", unitDisplay: "short" }, delta: "absolute", positive: "down", caption: "Past 12 intervals of 5 min" },
    { id: "mis", label: "Wrong item", value: mis[mis.length - 1]!, history: mis, format: { style: "percent", maximumFractionDigits: 1 }, delta: "absolute", positive: "down", caption: "Past 12 intervals of 5 min" },
  ];

  return (
    <div className="mx-auto w-full max-w-[580px] p-4 pb-60 sm:p-6 sm:pb-60">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[14px] font-semibold tracking-[-0.01em]">North warehouse, aisle 4–9</h3>
        <div className="flex gap-2">
          <button
            type="button"
            className={buttonClass("secondary", "sm")}
            onClick={() => {
              push(setPicks, 541);
              push(setDock, 23);
              push(setMis, 0.027);
            }}
          >
            Conveyor jams
          </button>
          <button
            type="button"
            className={buttonClass("secondary", "sm")}
            onClick={() => {
              push(setPicks, 702);
              push(setDock, 9);
              push(setMis, 0.008);
            }}
          >
            Back to normal
          </button>
        </div>
      </div>
      <MetricTicker metrics={metrics} label="North warehouse status" />
      <p className="mt-2 text-[12.5px] text-muted-foreground">Truck wait and wrong items should go down, so their increases show in red.</p>
    </div>
  );
}
