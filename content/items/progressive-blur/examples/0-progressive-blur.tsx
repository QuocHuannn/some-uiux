"use client";

import { useState } from "react";
import { ProgressiveBlur, type BlurSide } from "@/components/ui/some-uiux/progressive-blur/progressive-blur";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Progressive Blur";
export const flush = true;

const STRENGTHS = { soft: 6, medium: 12, strong: 24 } as const;
type Strength = keyof typeof STRENGTHS;

const EVENTS = [
  { who: "Maya Okafor", what: "approved the deploy of release 2.4.0", when: "2m", dot: "bg-emerald-500" },
  { who: "Research agent", what: "finished 18 sources on churn in self-serve plans", when: "6m", dot: "bg-indigo-500" },
  { who: "Theo Lindqvist", what: "commented on the onboarding checklist draft", when: "14m", dot: "bg-sky-500" },
  { who: "Support agent", what: "drafted 12 replies that are waiting for review", when: "21m", dot: "bg-amber-500" },
  { who: "Priya Raman", what: "invited two people to the Growth workspace", when: "38m", dot: "bg-sky-500" },
  { who: "Code agent", what: "opened a pull request that fixes duplicate webhooks", when: "1h", dot: "bg-indigo-500" },
  { who: "Jonas Berg", what: "changed the nightly run to start at 02:00", when: "2h", dot: "bg-sky-500" },
  { who: "Billing", what: "renewed the Team plan for 12 seats", when: "3h", dot: "bg-emerald-500" },
  { who: "Data agent", what: "refreshed the weekly retention dashboard", when: "5h", dot: "bg-indigo-500" },
  { who: "Sana Whitfield", what: "archived three runs older than 90 days", when: "1d", dot: "bg-sky-500" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function ProgressiveBlurExample() {
  const [side, setSide] = useState<BlurSide>("bottom");
  const [strength, setStrength] = useState<Strength>("medium");
  const [tint, setTint] = useState(true);

  return (
    <>
      <div className="flex justify-center px-4 py-12">
        <div className="relative w-full max-w-[448px] overflow-hidden rounded-2xl border bg-background">
          <div tabIndex={0} role="region" aria-label="Activity" className={cn("h-[352px] overflow-y-auto rounded-2xl", focusRing, "focus-visible:outline-offset-[-2px]")}>
            <ul className={cn("flex flex-col px-5", side === "bottom" ? "pt-4 pb-28" : "pt-28 pb-4")}>
              {EVENTS.map((e) => (
                <li key={e.who + e.when} className="flex gap-3 border-b py-3 last:border-b-0">
                  <span className={cn("mt-[7px] size-1.5 flex-none rounded-full", e.dot)} aria-hidden="true" />
                  <p className="min-w-0 flex-1 text-[13.5px] leading-[1.5]">
                    <span className="font-medium">{e.who}</span> <span className="text-muted-foreground">{e.what}</span>
                  </p>
                  <span className="flex-none text-[12px] tabular-nums text-muted-foreground">{e.when}</span>
                </li>
              ))}
            </ul>
          </div>
          <ProgressiveBlur side={side} size="120px" strength={STRENGTHS[strength]} tint={tint} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Side">
            <SegmentedControl
              aria-label="Side"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as BlurSide)}
              options={[
                { value: "bottom", label: "Bottom" },
                { value: "top", label: "Top" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Strength">
            <SegmentedControl
              aria-label="Strength"
              size="sm"
              value={strength}
              onValueChange={(v) => setStrength(v as Strength)}
              options={[
                { value: "soft", label: "Soft" },
                { value: "medium", label: "Medium" },
                { value: "strong", label: "Strong" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={tint} icon={tint ? <Check /> : undefined} className={tint ? PRESSED : UNPRESSED} onClick={() => setTint(!tint)}>
            Tint
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
