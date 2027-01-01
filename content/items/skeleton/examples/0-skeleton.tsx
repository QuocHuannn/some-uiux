"use client";

import { useState } from "react";
import { Skeleton, SkeletonGate } from "@/components/ui/some-uiux/skeleton";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Skeleton";
export const flush = true;

const STATS = [
  { label: "Runs", value: "1,284" },
  { label: "Success", value: "98.4%" },
  { label: "Cost", value: "$42.10" },
];
const RUNS = [
  { id: "#1284", title: "Backfill tax IDs", status: "Done", ok: true, time: "4 m 12 s" },
  { id: "#1283", title: "Reconcile Paylane payouts", status: "Needs review", ok: false, time: "9 m 40 s" },
  { id: "#1282", title: "Draft dunning emails", status: "Done", ok: true, time: "2 m 03 s" },
];

function RunCard() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="flex size-10 flex-none items-center justify-center rounded-[10px] bg-foreground text-[13px] font-semibold text-background">BR</div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-4 font-semibold">Billing run</p>
          <p className="text-[13px] leading-[18px] text-muted-foreground">Week of 10 Nov · 3 agents</p>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[12.5px] leading-4 font-medium text-emerald-700 dark:text-emerald-400">On track</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {STATS.map((s) => (
          <div key={s.label} className="rounded-xl border px-3 py-2.5">
            <p className="text-[12.5px] leading-4 text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-[17px] leading-5 font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
      <ul className="divide-y rounded-xl border">
        {RUNS.map((r) => (
          <li key={r.id} className="flex h-[41px] items-center gap-3 px-3 text-[13px]">
            <span className="w-12 text-muted-foreground tabular-nums">{r.id}</span>
            <span className="min-w-0 flex-1 truncate">{r.title}</span>
            <span className={cn("text-[12.5px] font-medium", r.ok ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>{r.status}</span>
            <span className="w-[4rem] text-right text-muted-foreground tabular-nums">{r.time}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RunCardSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 flex-none rounded-[10px]" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="h-6 w-[69px] flex-none rounded-full" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {STATS.map((s) => (
          <div key={s.label} className="flex h-[62px] flex-col gap-2 rounded-xl border px-3 py-3">
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
      <div className="divide-y rounded-xl border">
        {RUNS.map((r) => (
          <div key={r.id} className="flex h-[41px] items-center gap-3 px-3">
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-3 flex-1" />
            <Skeleton className="h-3 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SkeletonExample() {
  // It waits until you say that the data is there.
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex flex-col items-center gap-5 px-4 pt-[41px] pb-[42px]">
      <div className="w-full max-w-[480px] rounded-2xl border bg-card p-5 shadow-[0_4px_14px_-6px_rgb(0_0_0/0.1)]">
        <SkeletonGate loading={loading} skeleton={<RunCardSkeleton />}>
          <RunCard />
        </SkeletonGate>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={loading ? "loading" : "loaded"}
              onValueChange={(v) => setLoading(v === "loading")}
              options={[
                { value: "loading", label: "Loading" },
                { value: "loaded", label: "Loaded" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
