"use client";

import { useState } from "react";
import { SparkChart } from "@/components/ui/some-uiux/spark-chart/spark-chart";
import { Card } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { QUEUE, RUNS } from "./data";

export const title = "Stat tiles";

const usd = (n: number) => `$${n.toFixed(2)}`;
const total = (key: "ok" | "failed" | "cost") => RUNS.reduce((s, d) => s + d[key], 0);

function Legend({ items }: { items: { label: string; color: string; dashed?: boolean; square?: boolean }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          {i.square ? (
            <span aria-hidden="true" className="size-2 rounded-[3px]" style={{ background: i.color }} />
          ) : (
            <span aria-hidden="true" className="h-0 w-3 border-t-2" style={{ borderColor: i.color, borderStyle: i.dashed ? "dashed" : "solid" }} />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export default function StatTilesExample() {
  const [stack, setStack] = useState("stacked");
  const [data, setData] = useState("sample");
  const empty = data === "empty";

  return (
    <>
      <div className="grid w-full max-w-[880px] gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-4">
          <p className="text-[12.5px] text-muted-foreground">Agent runs this week</p>
          <p className="mt-1 text-[22px] leading-tight font-semibold tracking-tight tabular-nums">{empty ? "0" : (total("ok") + total("failed")).toLocaleString("en-US")}</p>
          <SparkChart
            className="mt-3"
            type="bar"
            stack={stack === "stacked"}
            data={empty ? [] : RUNS}
            x="day"
            series={[
              { key: "ok", label: "Succeeded" },
              { key: "failed", label: "Failed", color: "var(--chart-5, oklch(0.62 0.19 20))" },
            ]}
            label="Agent runs per day this week"
            format={(n) => n.toLocaleString("en-US")}
            height={44}
          />
          <Legend items={[{ label: "Succeeded", color: "var(--chart-1)", square: true }, { label: "Failed", color: "var(--chart-5)", square: true }]} />
        </Card>
        <Card className="p-4">
          <p className="text-[12.5px] text-muted-foreground">Model spend</p>
          <p className="mt-1 text-[22px] leading-tight font-semibold tracking-tight tabular-nums">{empty ? usd(0) : usd(total("cost"))}</p>
          <SparkChart
            className="mt-3"
            data={empty ? [] : RUNS}
            x="day"
            series={[
              { key: "cost", label: "This week" },
              { key: "lastWeek", label: "Last week", color: "var(--chart-2, oklch(0.62 0 0))", dashed: true },
            ]}
            label="Model spend per day, this week against last week"
            format={usd}
            smooth
            height={44}
          />
          <Legend items={[{ label: "This week", color: "var(--chart-1)" }, { label: "Last week", color: "var(--chart-2)", dashed: true }]} />
        </Card>
        <Card className="p-4 sm:col-span-2 lg:col-span-1">
          <p className="text-[12.5px] text-muted-foreground">Queue depth, last 24 hours</p>
          <p className="mt-1 text-[22px] leading-tight font-semibold tracking-tight tabular-nums">{empty ? "0" : QUEUE[QUEUE.length - 1]!.depth}</p>
          <SparkChart className="mt-3" type="area" data={empty ? [] : QUEUE} x="t" series={[{ key: "depth", label: "Jobs waiting" }]} label="Jobs waiting in the queue, every 30 minutes over the last 24 hours" format={(n) => `${n} jobs`} height={44} />
          <p className="mt-3 text-[12px] text-muted-foreground">Peak {empty ? 0 : Math.max(...QUEUE.map((q) => q.depth))} jobs at {empty ? "-" : QUEUE.reduce((a, b) => (b.depth > a.depth ? b : a)).t}</p>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Runs">
            <SegmentedControl aria-label="Runs" size="sm" value={stack} onValueChange={setStack} options={[{ value: "stacked", label: "Stacked" }, { value: "grouped", label: "Grouped" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={data} onValueChange={setData} options={[{ value: "sample", label: "Sample" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
