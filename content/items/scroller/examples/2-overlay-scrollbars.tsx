"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Scroller } from "@/components/ui/some-uiux/scroller/scroller";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Overlay scrollbars";

const EVENTS = [
  "Run started by the nightly schedule",
  "Fetched 14 sources from the knowledge base",
  "Summarised refunds.md (2,140 tokens)",
  "Summarised shipping-and-returns-policy-for-international-orders.md (3,902 tokens)",
  "Checked 9 citations, 1 needs a newer source",
  "Wrote the weekly digest draft",
  "Waiting for a reviewer",
  "Reviewer approved with two comments",
  "Applied the comments",
  "Published to the team channel",
];

const TEMPLATES = ["Bug report", "Weekly digest", "Release notes", "Interview guide", "Postmortem", "Onboarding plan", "Research brief", "Launch checklist"];

/** Minutes since midnight as HH:MM. */
const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export default function OverlayScrollbarsExample() {
  const [mode, setMode] = useState("auto");
  const [count, setCount] = useState(6);
  const overlay = mode === "always" ? "always" : true;
  return (
    <>
      <div className="mx-auto grid w-full max-w-[520px] gap-6 px-4 py-8 sm:px-6">
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium">Run log</p>
            <div className="flex gap-1.5">
              <Button variant="ghost" size="xs" onClick={() => setCount((n) => Math.max(1, n - 3))} disabled={count <= 1}>
                Fewer
              </Button>
              <Button variant="secondary" size="xs" onClick={() => setCount((n) => n + 3)}>
                Add 3 events
              </Button>
            </div>
          </div>
          {/* The frame grows with its content up to max-h-56; the thumb appears only once it overflows. */}
          <Scroller label="Run log" overlayScrollbars={overlay} fade={24} className="max-h-56 rounded-xl border bg-card" viewportClassName="px-4 py-3">
            <ol className="grid gap-2.5 text-[13px]">
              {Array.from({ length: count }, (_, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-10 flex-none font-mono text-xs text-muted-foreground tabular-nums">{clock(9 * 60 + i * 7)}</span>
                  <span className="min-w-0 break-words">{EVENTS[i % EVENTS.length]}</span>
                </li>
              ))}
            </ol>
          </Scroller>
        </div>
        <div className="grid gap-2">
          <p className="text-[13px] font-medium">Templates</p>
          <Scroller orientation="horizontal" label="Templates" overlayScrollbars={overlay} wheelToHorizontal fade={24} viewportClassName="snap-x snap-mandatory scroll-px-1 pb-3">
            <div className="flex w-max gap-3 p-1">
              {TEMPLATES.map((t, i) => (
                <div key={t} className="flex h-24 w-40 flex-none snap-start flex-col justify-between rounded-xl border bg-card p-3">
                  <span className="text-[13px] font-medium">{t}</span>
                  <span className="text-xs text-muted-foreground">{3 + ((i * 5) % 9)} sections</span>
                </div>
              ))}
            </div>
          </Scroller>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scrollbars">
            <SegmentedControl
              aria-label="Scrollbars"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "auto", label: "While scrolling" },
                { value: "always", label: "Always" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
