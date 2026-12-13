"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ThemeToggle, type RevealVariant } from "@/components/ui/some-uiux/theme-toggle";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Theme Toggle";
export const flush = true;

const SPEEDS = { fast: 280, slow: 1200 } as const;
type Speed = keyof typeof SPEEDS;

const STATS = [
  { label: "Runs", value: "1,284", delta: "+12.4%" },
  { label: "Success", value: "98.4%", delta: "+0.6 pt" },
  { label: "Cost", value: "$42.10", delta: "-3.1%" },
];
const BARS = [
  { day: "M", h: 18 },
  { day: "T", h: 26 },
  { day: "W", h: 22 },
  { day: "T", h: 33 },
  { day: "F", h: 29 },
  { day: "S", h: 37 },
  { day: "S", h: 40, today: true },
];
const TASKS = [
  { title: "Backfill tax IDs", status: "Done" },
  { title: "Reconcile Paylane payouts", status: "Needs review" },
];

export default function ThemeToggleExample() {
  const [variant, setVariant] = useState<RevealVariant>("circle");
  const [speed, setSpeed] = useState<Speed>("fast");

  return (
    <div className="flex justify-center px-4 pt-12 pb-[45px]">
      <div className="w-full max-w-[312px] overflow-hidden rounded-[16px] border bg-card shadow-[0_2px_8px_rgb(0_0_0/0.06)]">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-[6px] bg-foreground text-[10px] font-semibold text-background">N</span>
            <span className="text-[13.5px] font-semibold">Northwind</span>
          </div>
          <ThemeToggle variant={variant} duration={SPEEDS[speed]} size="sm" />
        </div>
        <div className="flex flex-col gap-4 p-5">
          <div>
            <div className="text-[12.5px] text-muted-foreground">Week of 10 Nov</div>
            <div className="text-[17px] font-semibold tracking-tight">Agent runs</div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {STATS.map((s) => (
              <div key={s.label} className="rounded-[12px] border px-3 py-2">
                <div className="text-[12px] text-muted-foreground">{s.label}</div>
                <div className="text-[17px] font-semibold tabular-nums">{s.value}</div>
                <div className="text-[11.5px] text-emerald-700 tabular-nums dark:text-emerald-400">{s.delta}</div>
              </div>
            ))}
          </div>
          <div className="flex items-end justify-between gap-2 rounded-[12px] border px-3 pt-[11px] pb-1.5">
            {BARS.map((b, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <div className={b.today ? "w-full rounded-[4px] bg-neutral-900 dark:bg-neutral-200" : "w-full rounded-[4px] bg-[color-mix(in_srgb,var(--foreground)_18%,transparent)]"} style={{ height: b.h }} />
                <span className="text-[10px] text-muted-foreground">{b.day}</span>
              </div>
            ))}
          </div>
          <div className="divide-y rounded-[12px] border">
            {TASKS.map((t) => (
              <div key={t.title} className="flex items-center justify-between px-3 py-2 text-[13px]">
                <span>{t.title}</span>
                <span className="text-muted-foreground">{t.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reveal">
            <SegmentedControl
              size="sm"
              aria-label="Reveal"
              value={variant}
              onValueChange={(v) => setVariant(v as RevealVariant)}
              options={[
                { value: "circle", label: "Circle" },
                { value: "wipe", label: "Wipe" },
                { value: "fade", label: "Fade" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl
              size="sm"
              aria-label="Speed"
              value={speed}
              onValueChange={(v) => setSpeed(v as Speed)}
              options={[
                { value: "fast", label: "280ms" },
                { value: "slow", label: "Slow" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
