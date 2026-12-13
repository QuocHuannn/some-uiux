"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SPRING_PRESETS, springEasing } from "@/components/ui/some-uiux/spring-playground/spring-playground";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "A spring as a CSS transition";
export const flush = true;

const CHOICES = ["balanced", "snappy", "bouncy", "no-bounce"];

const SUITES = [
  { name: "Tool calling", passed: 88, cases: 96 },
  { name: "Retrieval answers", passed: 180, cases: 180 },
  { name: "Refusals", passed: 144, cases: 144 },
];

export default function SpringAsCssExample() {
  const [preset, setPreset] = useState("bouncy");
  const [open, setOpen] = useState(true);
  const toggle = useRef<HTMLButtonElement>(null);
  const config = (SPRING_PRESETS.find((p) => p.id === preset) ?? SPRING_PRESETS[0]!).config;
  const { duration, easing } = useMemo(() => springEasing(config), [config]);

  return (
    <>
      <div className="flex flex-col items-center gap-5 px-4 py-10">
        <div className="relative h-[288px] w-full max-w-[360px] overflow-hidden rounded-2xl border bg-[color-mix(in_srgb,var(--muted)_45%,var(--background))]">
          <p className="px-4 pt-4 text-[12.5px] font-medium">Nightly evals · eval-set v14</p>
          <ul className="mt-2 grid px-4 text-[12.5px]">
            {SUITES.map((s) => (
              <li key={s.name} className="flex items-baseline justify-between gap-3 border-b border-border/70 py-2 last:border-0">
                <span className="truncate">{s.name}</span>
                <span className="flex-none text-muted-foreground tabular-nums">
                  {s.passed} of {s.cases} passed
                </span>
              </li>
            ))}
          </ul>
          <div
            inert={!open}
            aria-hidden={!open}
            className="absolute inset-x-3 bottom-3 rounded-xl border bg-card p-3.5 shadow-sm transition-[translate,opacity] duration-(--su-spr-d) ease-(--su-spr-e) motion-reduce:transition-none"
            style={{ "--su-spr-d": `${duration}ms`, "--su-spr-e": easing, translate: open ? "0 0" : "0 calc(100% + 16px)", opacity: open ? 1 : 0 } as CSSProperties}
          >
            <p className="text-[13.5px] font-medium">Run finished: 412 of 420 passed</p>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">8 regressions in tool calling · 18m 42s · $3.86</p>
            <div className="mt-3 flex gap-2">
              <Button size="xs" variant="secondary">
                View failures
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setOpen(false);
                  toggle.current?.focus();
                }}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2">
          <Button ref={toggle} variant="secondary" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? "Hide the result" : "Show the result"}
          </Button>
          <p className="text-center text-[12px] text-muted-foreground tabular-nums">
            transition: translate {duration}ms linear(…)
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Spring">
            <SegmentedControl
              aria-label="Spring"
              size="sm"
              value={preset}
              onValueChange={setPreset}
              options={SPRING_PRESETS.filter((p) => CHOICES.includes(p.id)).map((p) => ({ value: p.id, label: p.label }))}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
