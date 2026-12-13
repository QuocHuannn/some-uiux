"use client";

import { Sparkline } from "@/components/ui/some-uiux/chart/chart";

export const title = "Sparkline";

const cards = [
  { label: "Requests", smooth: true, value: "48.2k", delta: "+12% vs last week", values: [10, 22, 26, 21, 19, 35, 50, 52, 44, 46, 65, 75, 72, 67, 78, 90, 99] },
  { label: "Tokens", smooth: false, value: "9.6M", delta: "+4% vs last week", values: [3, 3.1, 3, 3.2, 3.1, 7.5, 4.5, 3.4, 3.2, 3.4, 3.1, 3.2, 10, 4.5, 3.4, 3.2, 3.3, 3.1, 3.4, 5.8, 3.8, 3.3, 3.1, 3.4, 3.2, 3.1] },
  { label: "Cost", smooth: false, value: "$142", delta: "-3% vs last week", values: [2, 2, 2.1, 2, 2.2, 2.2, 4.8, 4.9, 5, 5.1, 5, 5, 5.2, 5.1, 5.1, 5.2, 8, 8.1, 8, 8.2, 8.1, 8.3, 8.2] },
];

export default function SparklineExample() {
  return (
    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl border bg-card p-4">
          <div className="text-[13px] text-muted-foreground">{c.label}</div>
          <div className="text-[23px] leading-[30px] font-semibold tabular-nums">{c.value}</div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 text-[13px] leading-5 text-muted-foreground">{c.delta}</div>
            <Sparkline values={c.values} label={`${c.label} trend`} area endDot smooth={c.smooth} width={96} height={32} className="shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );
}
