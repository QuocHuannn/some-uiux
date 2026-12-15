"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MultiSelect, type MultiSelectOption } from "@/components/ui/some-uiux/multi-select/multi-select";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Multi Select";

const AREAS: MultiSelectOption[] = [
  { value: "motion", label: "Motion", group: "Design" },
  { value: "typography", label: "Typography", group: "Design" },
  { value: "color", label: "Colour and contrast", group: "Design" },
  { value: "layout", label: "Layout and spacing", group: "Design" },
  { value: "a11y", label: "Accessibility", description: "Keyboard, screen readers, focus order", group: "Quality" },
  { value: "perf", label: "Performance", description: "First load, interaction latency", group: "Quality" },
  { value: "i18n", label: "Localisation", group: "Quality" },
  { value: "security", label: "Security review", description: "Needs a second reviewer", group: "Quality", disabled: true },
  { value: "prompts", label: "Prompt wording", group: "AI" },
  { value: "evals", label: "Eval coverage", group: "AI" },
  { value: "fallbacks", label: "Fallbacks when the model refuses, times out or answers in the wrong language", group: "AI" },
  { value: "cost", label: "Token cost", group: "AI" },
];

const CHIPS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
];
const STATES = [
  { value: "default", label: "Default" },
  { value: "invalid", label: "Invalid" },
  { value: "disabled", label: "Disabled" },
];
const SIZES = [
  { value: "md", label: "Medium" },
  { value: "sm", label: "Small" },
  { value: "lg", label: "Large" },
];

export default function MultiSelectExample() {
  const [chips, setChips] = useState("2");
  const [state, setState] = useState("default");
  const [size, setSize] = useState<"sm" | "md" | "lg">("md");
  const [areas, setAreas] = useState<string[]>(["motion", "a11y"]);
  return (
    <>
      <div className="mx-auto grid w-full max-w-sm gap-3 py-8">
        <MultiSelect
          label="Focus areas"
          options={AREAS}
          value={areas}
          onValueChange={setAreas}
          maxVisible={Number(chips)}
          size={size}
          description={state === "invalid" ? undefined : "Pick the areas this review should cover."}
          invalid={state === "invalid"}
          disabled={state === "disabled"}
        />
        {state === "invalid" && <p className="m-0 -mt-1.5 text-[12px] text-red-600 dark:text-red-400">Pick at least three areas.</p>}
        <p className="m-0 text-[12px] text-muted-foreground">
          Value: <code className="font-mono">[{areas.join(", ")}]</code>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Chips">
            <SegmentedControl aria-label="Chips" size="sm" value={chips} onValueChange={setChips} options={CHIPS} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md" | "lg")} options={SIZES} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
