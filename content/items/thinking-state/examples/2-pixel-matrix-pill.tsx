"use client";

import { useState } from "react";
import { MATRIX_PATTERNS, ThinkingIndicatorMatrix, type MatrixPattern, type MatrixTone } from "@/components/ui/some-uiux/thinking-indicator-matrix/thinking-indicator-matrix";
import { Select } from "@/components/ui/some-uiux/select";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Pixel matrix pill";

type Surface = "obsidian" | "adaptive";
const LABELS = ["Thinking", "Reasoning", "Searching docs", "Checking SQL"];

export default function PixelMatrixPillExample() {
  const [pattern, setPattern] = useState<MatrixPattern>("ring");
  const [tone, setTone] = useState<MatrixTone>("amber");
  const [surface, setSurface] = useState<Surface>("obsidian");
  const [grid, setGrid] = useState<5 | 6>(5);
  const [label, setLabel] = useState("Thinking");
  const [active, setActive] = useState(true);
  const current = MATRIX_PATTERNS.find((p) => p.value === pattern)!;
  const shared = { tone, surface, grid, label, active } as const;

  return (
    <>
      <div className="flex w-full flex-col gap-6 py-2">
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card px-4 py-8 shadow-xs">
          <ThinkingIndicatorMatrix variant={pattern} {...shared} />
          <span className="text-[13px] text-muted-foreground">
            {current.title} · {current.description}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3 px-0.5">
            <span className="text-[13.5px] font-medium">All 12 patterns</span>
            <span className="text-[12.5px] text-muted-foreground">Click any card to inspect</span>
          </div>
          <ul className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3">
            {MATRIX_PATTERNS.map((p) => (
              <li key={p.value}>
                <button
                  type="button"
                  aria-pressed={pattern === p.value}
                  onClick={() => setPattern(p.value)}
                  className={cn(
                    "flex w-full flex-col items-center gap-2 rounded-xl bg-card px-3 pt-4 pb-3.5 text-center transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out)",
                    pattern === p.value ? "shadow-[inset_0_0_0_2px_var(--foreground)]" : "shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_25%,transparent)]",
                    focusRing,
                  )}
                >
                  <ThinkingIndicatorMatrix variant={p.value} size="sm" {...shared} />
                  <span className="mt-1 text-[13.5px] font-medium">{p.title}</span>
                  <span className="text-[12.5px] text-muted-foreground">{p.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pattern">
            <Select aria-label="Pattern" size="sm" className="w-48" value={pattern} onChange={(e) => setPattern(e.target.value as MatrixPattern)} options={MATRIX_PATTERNS.map((p) => ({ value: p.value, label: p.title }))} />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as MatrixTone)}
              options={[
                { value: "amber", label: "Amber" },
                { value: "accent", label: "Accent" },
                { value: "emerald", label: "Emerald" },
                { value: "sky", label: "Sky" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Surface">
            <SegmentedControl
              aria-label="Surface"
              size="sm"
              value={surface}
              onValueChange={(v) => setSurface(v as Surface)}
              options={[
                { value: "obsidian", label: "Obsidian" },
                { value: "adaptive", label: "Adaptive" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Grid">
            <SegmentedControl
              aria-label="Grid"
              size="sm"
              value={String(grid)}
              onValueChange={(v) => setGrid(Number(v) as 5 | 6)}
              options={[
                { value: "5", label: "5x5" },
                { value: "6", label: "6x6" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Label">
            <SegmentedControl aria-label="Label" size="sm" value={label} onValueChange={setLabel} options={LABELS.map((l) => ({ value: l, label: l }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle variant="outline" size="sm" pressed={active} onPressedChange={setActive}>
            Active
          </Toggle>
        </div>
      </ExamplePanel>
    </>
  );
}
