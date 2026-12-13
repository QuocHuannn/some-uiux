"use client";

import { useState } from "react";
import { TabOverload } from "@/components/ui/some-uiux/illustrations/tab-overload";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Tab Overload";
export const flush = true;

const TITLES = ["Docs", "Inbox", "Board", "Logs", "Notes"];
const HIGHLIGHT = ["pointer", "0", "1", "2"];
const HIGHLIGHT_LABELS = ["Pointer", "First", "Second", "Third"];
const ACCENTS = [
  { value: "#6366f1", label: "Indigo" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "#f97316", label: "Orange" },
  { value: "#10b981", label: "Emerald" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function TabOverloadExample() {
  const [count, setCount] = useState("4");
  const [highlight, setHighlight] = useState("pointer");
  const [color, setColor] = useState(ACCENTS[0].value);
  const [cycle, setCycle] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <div className="w-full max-w-[352px] overflow-hidden rounded-2xl border border-border bg-card dark:[background:color-mix(in_srgb,var(--card)_78%,#000)]">
          <div className="border-b border-border bg-muted/40 p-4">
            <TabOverload
              windows={TITLES.slice(0, Number(count))}
              active={highlight === "pointer" ? undefined : Number(highlight)}
              color={color}
              cycle={cycle}
              paused={paused}
            />
          </div>
          <div className="px-5 pt-4 pb-4">
            <h3 className="text-[14.5px] font-semibold text-foreground">Every tab, one place</h3>
            <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">Agents keep the work you had open in sight, so nothing gets lost behind the next window.</p>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Windows">
            <SegmentedControl aria-label="Windows" size="sm" value={count} onValueChange={setCount} options={["3", "4", "5"].map((n) => ({ value: n, label: n }))} />
          </PanelRow>
          <PanelRow label="Highlight">
            <SegmentedControl aria-label="Highlight" size="sm" value={highlight} onValueChange={setHighlight} options={HIGHLIGHT.map((v, i) => ({ value: v, label: HIGHLIGHT_LABELS[i] }))} />
          </PanelRow>
          <PanelRow label="Accent">
            <div role="radiogroup" aria-label="Accent" className="flex items-center gap-3.5 py-[3px] pl-1">
              {ACCENTS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={color === c.value}
                  aria-label={c.label}
                  onClick={() => setColor(c.value)}
                  className="size-5 rounded-full outline-offset-[3px] aria-checked:outline-2 aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch ?? c.value }}
                />
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={cycle} icon={cycle ? <Check /> : undefined} className={`px-2.5 ${cycle ? PRESSED : ""}`} onClick={() => setCycle((c) => !c)}>
            Cycle on its own
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} icon={paused ? <Check /> : undefined} className={`px-2.5 ${paused ? PRESSED : ""}`} onClick={() => setPaused((p) => !p)}>
            Paused
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
