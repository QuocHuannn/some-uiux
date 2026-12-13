"use client";

import { useMemo, useState } from "react";
import { AgentCli, PRESETS, PRESET_LABELS, type AgentCliPreset } from "@/components/ui/some-uiux/agent-cli/agent-cli";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { pageCountScript } from "../data";

export const title = "Agent CLI";

const AGENTS: Record<AgentCliPreset, { agent: string; model: string }> = {
  neutral: { agent: "Agent", model: "Atlas 5" },
  plum: { agent: "Plum", model: "Atlas Max 5" },
  mono: { agent: "Mono", model: "Nova 5" },
  tide: { agent: "Tide", model: "Lumen 2 Pro" },
  ember: { agent: "Ember", model: "Deepline 3" },
};

export default function AgentCliExample() {
  const [preset, setPreset] = useState<AgentCliPreset>("neutral");
  const [lastPrompt, setLastPrompt] = useState<"scripted" | "you">("scripted");
  const [round, setRound] = useState(0);
  const steps = useMemo(() => pageCountScript({ ...AGENTS[preset], lastPrompt }), [preset, lastPrompt]);

  return (
    <>
      <AgentCli key={`${preset}-${lastPrompt}-${round}`} steps={steps} preset={preset} autoPlay="in-view" className="w-full" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Theme">
            <Select aria-label="Theme" size="sm" className="w-40" value={preset} onChange={(e) => setPreset(e.target.value as AgentCliPreset)} options={PRESETS.map((p) => ({ value: p, label: PRESET_LABELS[p] }))} />
          </PanelRow>
          <PanelRow label="Last prompt">
            <SegmentedControl
              aria-label="Last prompt"
              size="sm"
              value={lastPrompt}
              onValueChange={(v) => setLastPrompt(v as "scripted" | "you")}
              options={[
                { value: "scripted", label: "Scripted" },
                { value: "you", label: "You answer" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" onClick={() => setRound((r) => r + 1)}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
