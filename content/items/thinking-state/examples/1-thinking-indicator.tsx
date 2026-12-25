"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { THINKING_VARIANTS, ThinkingIndicator, ThinkingMark, type ThinkingIndicatorTone, type ThinkingIndicatorVariant } from "@/components/ui/some-uiux/thinking-state/thinking-indicator";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { cn } from "@/lib/some-uiux/utils";

export const title = "Thinking Indicator";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const MODELS = [
  { id: "auto", name: "Auto", detail: "Picks a model for each task" },
  { id: "deep", name: "Deep", detail: "Deepest reasoning" },
  { id: "balanced", name: "Balanced", detail: "Fast and capable" },
  { id: "quick", name: "Quick", detail: "Quickest, for small tasks" },
];

export default function ThinkingIndicatorExample() {
  const [variant, setVariant] = useState<ThinkingIndicatorVariant>("grid");
  const [tone, setTone] = useState<ThinkingIndicatorTone>("accent");
  const [timer, setTimer] = useState(true);
  const [shimmer, setShimmer] = useState(true);
  const [active, setActive] = useState(true);
  const [run, setRun] = useState(0);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[656px] flex-col px-4 pt-8 pb-8">
        <div className="self-end rounded-2xl bg-muted px-3.5 py-2 text-[14px] text-foreground">Compare the three trackers on price and Forge sync.</div>
        <ThinkingIndicator key={run} className="mt-4 ml-1" variant={variant} tone={tone} showTimer={timer} shimmer={shimmer} active={active} />
        <ChatComposer
          className="mt-2"
          placeholder="Reply…"
          busy={active}
          onStop={() => setActive(false)}
          onSubmit={() => {
            setRun((r) => r + 1);
            setActive(true);
          }}
          models={MODELS}
        />
        <div className="mt-[22px] grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {THINKING_VARIANTS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === variant}
              onClick={() => setVariant(v)}
              className={cn(
                "flex h-[84px] flex-col items-center justify-center gap-3.5 rounded-xl border bg-card text-[12.5px] text-muted-foreground transition-colors hover:bg-muted/50",

              )}
            >
              <ThinkingMark variant={v} tone={tone} active={active} size={20} />
              {v}
            </button>
          ))}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Glyph">
            <SegmentedControl aria-label="Glyph" size="sm" value={variant} onValueChange={(v) => setVariant(v as ThinkingIndicatorVariant)} options={THINKING_VARIANTS.map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as ThinkingIndicatorTone)} options={[{ value: "accent", label: "Accent" }, { value: "neutral", label: "Neutral" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={timer} icon={timer ? <Check /> : undefined} className={timer ? PRESSED : UNPRESSED} onClick={() => setTimer((x) => !x)}>
            Timer
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={shimmer} icon={shimmer ? <Check /> : undefined} className={shimmer ? PRESSED : UNPRESSED} onClick={() => setShimmer((x) => !x)}>
            Shimmer
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto"
            onClick={() => {
              if (!active) setRun((r) => r + 1);
              setActive((a) => !a);
            }}
          >
            {active ? "Stop" : "Replay"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
