"use client";

import { useState } from "react";
import { WidgetStack, type WidgetStackItem } from "@/components/ui/some-uiux/widget-stack/widget-stack";

export const title = "Run stats in a sidebar";
export const flush = true;

function Stat({ name, value, note, bars, tone }: { name: string; value: string; note: string; bars: number[]; tone: string }) {
  const max = Math.max(...bars);
  return (
    <div className="flex h-full flex-col justify-between bg-card p-3.5">
      <p className="text-[12px] font-medium text-muted-foreground">{name}</p>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[24px] leading-none font-semibold tabular-nums">{value}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
        </div>
        <div aria-hidden="true" className="flex h-10 items-end gap-[3px]">
          {bars.map((b, i) => (
            <span key={i} className={`w-1.5 rounded-sm ${i === bars.length - 1 ? tone : "bg-foreground/15"}`} style={{ height: `${(b / max) * 100}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const STATS: WidgetStackItem[] = [
  { id: "runs", label: "Agent runs", content: <Stat name="Agent runs today" value="1,284" note="+9% on Wednesday" bars={[5, 7, 6, 8, 9, 7, 11]} tone="bg-chart-1" /> },
  { id: "cost", label: "Spend", content: <Stat name="Spend this week" value="$212.40" note="61% of the cap" bars={[3, 4, 4, 6, 5, 7, 6]} tone="bg-chart-4" /> },
  { id: "p95", label: "Latency", content: <Stat name="p95 latency" value="1.8 s" note="Steady since the cache fix" bars={[9, 8, 6, 5, 5, 4, 4]} tone="bg-chart-3" /> },
];

export default function RunStatsExample() {
  const [at, setAt] = useState(0);
  return (
    <div className="flex justify-center px-4 py-8">
      <aside className="w-full max-w-[280px] rounded-2xl border border-border bg-muted/40 p-3">
        <p className="mb-2 px-1 text-[12px] font-medium text-muted-foreground">Workspace health</p>
        <WidgetStack items={STATS} autoAdvance={false} index={at} onIndexChange={setAt} label="Workspace health" frameClassName="h-[112px] w-full rounded-xl" className="w-full" angle={60} />
        <p className="mt-2 px-1 text-[11px] text-muted-foreground" aria-hidden="true">
          {at + 1} of {STATS.length} · {STATS[at]?.label}
        </p>
      </aside>
    </div>
  );
}
