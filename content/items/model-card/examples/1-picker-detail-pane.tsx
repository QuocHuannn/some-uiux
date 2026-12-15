"use client";

import { useState } from "react";
import { ModelCard } from "@/components/ui/some-uiux/model-card/model-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { BENCHMARKS, MODELS } from "./demo-data";

export const title = "Picker detail pane";

export default function PickerDetailPane() {
  const [highlighted, setHighlighted] = useState(MODELS[1].id);
  const [chosen, setChosen] = useState(MODELS[0].id);
  const [view, setView] = useState<"details" | "compare">("compare");
  const [rival, setRival] = useState(MODELS[0].id);
  const model = MODELS.find((m) => m.id === highlighted) ?? MODELS[0];

  return (
    <>
      <div className="mx-auto grid w-full max-w-[640px] gap-3">
        <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
          Default model: <span className="font-medium text-foreground">{MODELS.find((m) => m.id === chosen)?.name}</span>
        </p>
        <ModelCard
          model={model}
          rivals={MODELS}
          benchmarks={BENCHMARKS}
          view={view}
          onViewChange={setView}
          compareWith={rival === model.id ? undefined : rival}
          onCompareWithChange={setRival}
          defaultMonthlyTokens={25_000_000}
          selected={chosen === model.id}
          selectLabel="Make default"
          onSelect={(m) => setChosen(m.id)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Highlighted">
            <SegmentedControl aria-label="Highlighted model" size="sm" value={highlighted} onValueChange={setHighlighted} options={MODELS.map((m) => ({ value: m.id, label: m.name }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
