"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { SparkChart } from "@/components/ui/some-uiux/spark-chart/spark-chart";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { SERVICES } from "./data";

export const title = "Spark Chart";

const ms = (n: number) => `${Math.round(n)} ms`;

export default function SparkChartExample() {
  const [type, setType] = useState<"line" | "area" | "bar">("line");

  return (
    <>
      <div className="w-full max-w-[640px]">
        <Card>
          <CardHeader>
            <CardTitle>Latency by service</CardTitle>
            <CardDescription>p95 over the last 14 days</CardDescription>
          </CardHeader>
          <table className="w-full table-fixed border-collapse text-[13px]">
            <thead>
              <tr className="border-y text-left text-[12px] text-muted-foreground">
                <th scope="col" className="py-2 pl-5 font-medium">Service</th>
                <th scope="col" className="w-[30%] py-2 pl-3 font-medium sm:w-[34%]">
                  <span className="sr-only">Trend</span>
                </th>
                <th scope="col" className="w-[5.5rem] py-2 pr-5 pl-3 text-right font-medium sm:w-[4.75rem] sm:pr-0">p95</th>
                <th scope="col" className="hidden w-[4.75rem] py-2 pr-5 pl-3 text-right font-medium sm:table-cell">Change</th>
              </tr>
            </thead>
            <tbody>
              {SERVICES.map((s) => {
                const last = [...s.data].reverse().find((d) => d.ms !== null)?.ms ?? 0;
                const good = s.change < 0;
                const Arrow = s.change < 0 ? ArrowDownRight : ArrowUpRight;
                const change = (
                  <span className={cn("inline-flex items-center gap-0.5 text-[12.5px] font-medium tabular-nums", good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                    <Arrow aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">{good ? "faster by" : "slower by"} </span>
                    {Math.abs(Math.round(s.change * 100))}%
                  </span>
                );
                return (
                  <tr key={s.name} className="border-b last:border-b-0">
                    <th scope="row" className="py-3 pl-5 text-left font-normal">
                      <span className="block truncate font-medium">{s.name}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{s.region}</span>
                    </th>
                    <td className="py-3 pl-3">
                      <SparkChart type={type} data={s.data} x="day" series={[{ key: "ms", label: "p95" }]} label={`${s.name} p95 latency, last 14 days`} format={ms} height={32} />
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right sm:pr-0">
                      <span className="block font-medium whitespace-nowrap tabular-nums">{ms(last)}</span>
                      <span className="block sm:hidden">{change}</span>
                    </td>
                    <td className="hidden py-3 pr-5 pl-3 text-right sm:table-cell">{change}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Type">
            <SegmentedControl
              aria-label="Type"
              size="sm"
              value={type}
              onValueChange={(v) => setType(v as typeof type)}
              options={[
                { value: "line", label: "Line" },
                { value: "area", label: "Area" },
                { value: "bar", label: "Bar" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
