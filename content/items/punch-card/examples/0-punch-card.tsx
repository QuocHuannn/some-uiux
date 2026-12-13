"use client";

import { useMemo, useState } from "react";
import { PunchCard } from "@/components/ui/some-uiux/punch-card/punch-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Punch Card";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));

/** A smooth, repeatable day by hour pattern: a working-day hump, a lighter weekend, and a little texture. */
function pattern(peak: number, start: number, end: number, weekend: number, seed: number): number[][] {
  return DAYS.map((_, d) =>
    HOURS.map((__, h) => {
      const inDay = h >= start && h <= end ? Math.sin(((h - start) / (end - start)) * Math.PI) : 0;
      const night = 0.04 + 0.03 * Math.cos((h / 24) * Math.PI * 2);
      const scale = d >= 5 ? weekend : 1 - d * 0.04;
      const texture = 0.85 + 0.3 * Math.abs(Math.sin(seed + d * 7.3 + h * 1.9));
      return Math.round(peak * scale * (Math.max(inDay, night) * texture));
    }),
  );
}

/** "Tue 13:00 to 14:00", or two hours when the card is narrow and the columns are merged. */
const hourRange = (day: string, from: string, to: string) => `${day} ${from}:00 to ${String(Number(to) + 1).padStart(2, "0")}:00`;

const DATASETS = {
  runs: { label: "Agent runs started", unit: "runs", values: pattern(186, 7, 20, 0.32, 1) },
  reviews: { label: "Human reviews", unit: "reviews", values: pattern(42, 9, 18, 0.08, 4) },
} as const;

export default function PunchCardExample() {
  const [set, setSet] = useState<keyof typeof DATASETS>("runs");
  const [cell, setCell] = useState<string | null>(null);
  const data = DATASETS[set];
  const busiest = useMemo(() => {
    let best = { d: 0, h: 0, v: -1 };
    data.values.forEach((row, d) => row.forEach((v, h) => v > best.v && (best = { d, h, v })));
    return best;
  }, [data]);

  return (
    <>
      <div className="w-full max-w-[860px]">
        <Card>
          <CardHeader>
            <CardTitle>{data.label} by hour</CardTitle>
            <CardDescription>
              Last 4 weeks. Busiest: {DAYS[busiest.d]} {HOURS[busiest.h]}:00, {busiest.v} {data.unit}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PunchCard
              key={set}
              label={`${data.label} by weekday and hour`}
              rows={DAYS}
              columns={HOURS}
              values={data.values as number[][]}
              unit={data.unit}
              columnLabelEvery={3}
              cellLabel={hourRange}
              onCellSelect={(c, v, [from, to]) => setCell(`${hourRange(DAYS[c.row]!, HOURS[from]!, HOURS[to]!)}: ${typeof v === "number" ? v : "no data"} ${data.unit}`)}
            />
            <p role="status" className="mt-3 min-h-[18px] text-[12.5px] text-muted-foreground">
              {cell ? `Opened ${cell}` : "Select a cell to drill into that hour."}
            </p>
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Measure">
            <SegmentedControl
              aria-label="Measure"
              size="sm"
              value={set}
              onValueChange={(v) => {
                setSet(v as keyof typeof DATASETS);
                setCell(null);
              }}
              options={[
                { value: "runs", label: "Runs" },
                { value: "reviews", label: "Reviews" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
