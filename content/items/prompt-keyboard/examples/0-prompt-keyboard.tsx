"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PromptKeyboard, type KeyboardLayout } from "@/components/ui/some-uiux/illustrations/prompt-keyboard/prompt-keyboard";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Prompt Keyboard";
export const flush = true;

const PROMPT_SETS = {
  agents: undefined,
  short: ["Review this diff", "Why did the build fail?", "Ship it"],
} as const;

const ACCENTS = [
  { name: "Indigo", value: "#6366f1" },
  { name: "Primary", value: "var(--primary)" },
  { name: "Orange", value: "#f97316" },
  { name: "Green", value: "#10b981" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function PromptKeyboardExample() {
  const [prompts, setPrompts] = useState<keyof typeof PROMPT_SETS>("agents");
  const [layout, setLayout] = useState<KeyboardLayout>("qwerty");
  const [speed, setSpeed] = useState("1");
  const [accent, setAccent] = useState(ACCENTS[0]!.value);
  const [floor, setFloor] = useState(true);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);

  return (
    <>
      <div className="flex w-full justify-center p-4 sm:p-8">
        <div className="w-full max-w-[34rem] overflow-hidden rounded-2xl border bg-card/40">
          <PromptKeyboard key={run} prompts={prompts === "agents" ? undefined : [...PROMPT_SETS.short]} layout={layout} speed={+speed} color={accent} floor={floor} paused={paused} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Prompts">
            <SegmentedControl aria-label="Prompts" size="sm" value={prompts} onValueChange={(v) => setPrompts(v as keyof typeof PROMPT_SETS)} options={[{ value: "agents", label: "Agents" }, { value: "short", label: "Short" }]} />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={layout} onValueChange={(v) => setLayout(v as KeyboardLayout)} options={[{ value: "qwerty", label: "QWERTY" }, { value: "qwertz", label: "QWERTZ" }, { value: "azerty", label: "AZERTY" }]} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "0.5", label: "0.5×" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }]} />
          </PanelRow>
          <PanelRow label="Accent">
            <div className="flex items-center gap-1.5" role="group" aria-label="Accent">
              {ACCENTS.map((a) => (
                <button
                  key={a.name}
                  type="button"
                  aria-label={a.name}
                  title={a.name}
                  aria-pressed={accent === a.value}
                  onClick={() => setAccent(a.value)}
                  className={`grid size-7 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${accent === a.value ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: a.value }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={floor} icon={floor ? <Check /> : undefined} className={floor ? PRESSED : "px-2.5 bg-transparent text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]"} onClick={() => setFloor((f) => !f)}>
              Gradient floor
            </Button>
            <Button variant="secondary" size="sm" aria-pressed={paused} icon={paused ? <Check /> : undefined} className={paused ? PRESSED : "px-2.5 bg-transparent text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]"} onClick={() => setPaused((p) => !p)}>
              Paused
            </Button>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
