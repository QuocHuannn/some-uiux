"use client";

import { useState } from "react";
import { WidgetStack, type WidgetStackItem } from "@/components/ui/some-uiux/widget-stack/widget-stack";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Widget Stack";
export const flush = true;

function Tide() {
  // Water level over the day: twelve readings, now at the fourth.
  const levels = [0.62, 0.78, 0.86, 0.8, 0.6, 0.38, 0.22, 0.18, 0.3, 0.5, 0.7, 0.82];
  const pts = levels.map((v, i) => `${(i / (levels.length - 1)) * 260},${70 - v * 56}`).join(" ");
  return (
    <div className="flex h-full flex-col justify-between bg-primary p-4 text-primary-foreground">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-[12px] font-medium opacity-80">Tide · Pier 7</p>
          <p className="mt-0.5 text-[32px] leading-none font-light tabular-nums">2.4 m</p>
        </div>
        <p className="text-[12px] opacity-80">Falling</p>
      </div>
      <svg viewBox="0 0 260 72" aria-hidden="true" className="h-12 w-full" preserveAspectRatio="none">
        <polyline points={pts} fill="none" stroke="currentColor" strokeOpacity="0.85" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <p className="flex justify-between text-[11px] opacity-80">
        <span>Low 16:40 · 0.6 m</span>
        <span>High 22:55</span>
      </p>
    </div>
  );
}

function Focus() {
  const done = 0.65;
  const c = 2 * Math.PI * 26;
  return (
    <div className="flex h-full items-center gap-5 bg-muted p-4">
      <div className="relative size-[84px] shrink-0">
        <svg viewBox="0 0 64 64" aria-hidden="true" className="size-full -rotate-90">
          <circle cx="32" cy="32" r="26" fill="none" className="stroke-foreground/10" strokeWidth="6" />
          <circle cx="32" cy="32" r="26" fill="none" className="stroke-chart-3" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${done * c} ${c}`} />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-[15px] font-semibold tabular-nums">17:30</span>
      </div>
      <div className="min-w-0">
        <p className="text-[12px] font-medium text-muted-foreground">Focus block</p>
        <p className="mt-0.5 text-[15px] leading-snug font-semibold">Draft the grant report</p>
        <p className="mt-1 text-[12px] text-muted-foreground">Round 2 of 3 · break at 11:20</p>
      </div>
    </div>
  );
}

function Agenda() {
  return (
    <div className="flex h-full flex-col gap-2 bg-card p-4">
      <p className="flex items-baseline justify-between">
        <span className="text-[12px] font-semibold text-chart-1 uppercase">Thursday</span>
        <span className="text-[12px] text-muted-foreground">2 left today</span>
      </p>
      {[
        ["Pottery class, wheel 3", "18:00 – 19:30", "border-chart-1"],
        ["Call Ilse about the van", "20:15", "border-chart-4"],
      ].map(([what, when, tone]) => (
        <div key={what} className={`rounded-lg border-l-[3px] bg-muted/60 px-2.5 py-1.5 ${tone}`}>
          <p className="truncate text-[13px] font-medium">{what}</p>
          <p className="text-[11px] text-muted-foreground">{when}</p>
        </div>
      ))}
    </div>
  );
}

function Plants() {
  const rows: [string, number][] = [
    ["Fiddle leaf", 0.2],
    ["Monstera", 0.55],
    ["String of pearls", 0.9],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 bg-muted p-4">
      <p className="text-[12px] font-medium text-muted-foreground">Soil moisture</p>
      {rows.map(([name, v]) => (
        <div key={name} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-[12px]">
          <span className="truncate font-medium">{name}</span>
          <span className="h-1.5 rounded-full bg-foreground/10">
            <span className={`block h-full rounded-full ${v < 0.3 ? "bg-amber-500" : "bg-chart-3"}`} style={{ width: `${v * 100}%` }} />
          </span>
          <span className="text-right text-muted-foreground tabular-nums">{Math.round(v * 100)}%</span>
        </div>
      ))}
      <p className="text-[11px] text-amber-700 dark:text-amber-400">Fiddle leaf wants water today</p>
    </div>
  );
}

const ITEMS: WidgetStackItem[] = [
  { id: "tide", label: "Tide", content: <Tide /> },
  { id: "focus", label: "Focus timer", content: <Focus /> },
  { id: "agenda", label: "Agenda", content: <Agenda /> },
  { id: "plants", label: "Plants", content: <Plants /> },
];

export default function WidgetStackExample() {
  const [auto, setAuto] = useState(true);
  const [index, setIndex] = useState(0);
  return (
    <>
      <div className="flex flex-col items-center gap-3 px-4 py-10">
        <WidgetStack key={String(auto)} items={ITEMS} autoAdvance={auto} index={index} onIndexChange={setIndex} label="Home widgets" />
        <p className="text-xs text-muted-foreground">Swipe the card up or down, or use the dots.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rotation">
            <Switch checked={auto} onCheckedChange={setAuto} label="Advance on its own" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
