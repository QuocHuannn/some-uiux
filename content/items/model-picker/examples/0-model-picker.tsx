"use client";

import { useState } from "react";
import { ModelList, ModelPicker, type ModelOption } from "@/components/ui/some-uiux/model-picker/model-picker";

export const title = "Model Picker";

const MODELS: ModelOption[] = [
  { id: "atlas-max-5", name: "Atlas Max 5", provider: "Atlas Labs", description: "Most capable, for long agent runs", context: 200_000, price: { input: 15, output: 75 }, speed: "deep", tags: ["Tools", "Vision", "Reasoning"] },
  { id: "atlas-5", name: "Atlas 5", provider: "Atlas Labs", description: "Balanced default for most agents", context: 200_000, price: { input: 3, output: 15 }, speed: "balanced", tags: ["Tools", "Vision", "Reasoning"], badge: "Default" },
  { id: "atlas-mini-5", name: "Atlas Mini 5", provider: "Atlas Labs", description: "Fast helpers and sub-agents", context: 200_000, price: { input: 0.8, output: 4 }, speed: "fast", tags: ["Tools", "Vision"] },
  { id: "nova-5", name: "Nova 5", provider: "Nova AI", description: "General purpose", context: 400_000, price: { input: 1.25, output: 10 }, speed: "balanced", tags: ["Tools", "Vision", "Reasoning"] },
  { id: "nova-5-mini", name: "Nova 5 Mini", provider: "Nova AI", context: 400_000, price: { input: 0.25, output: 2 }, speed: "fast", tags: ["Tools"] },
  { id: "lumen-2-pro", name: "Lumen 2 Pro", provider: "Lumen", description: "Very long context", context: 1_000_000, price: { input: 1.25, output: 10 }, speed: "balanced", tags: ["Tools", "Vision", "Reasoning"] },
  { id: "lumen-2-flash", name: "Lumen 2 Flash", provider: "Lumen", context: 1_000_000, price: { input: 0.3, output: 2.5 }, speed: "fast", tags: ["Tools", "Vision"], badge: "New" },
  { id: "fern-local", name: "Fern 4 (local)", provider: "Self-hosted", context: 128_000, price: { input: 0, output: 0 }, speed: "balanced", tags: ["Tools"], disabled: true, disabledReason: "Start the local server to use it" },
];

export default function Example() {
  const [orchestrator, setOrchestrator] = useState("atlas-5");
  const [sub, setSub] = useState("atlas-mini-5");
  const [inline, setInline] = useState("atlas-5");
  return (
    <div className="grid gap-6 py-2 lg:grid-cols-[1fr_1.15fr]">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <div className="text-[12.5px] text-muted-foreground">Orchestrator (popover)</div>
          <ModelPicker models={MODELS} value={orchestrator} onValueChange={setOrchestrator} />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="text-[12.5px] text-muted-foreground">Sub-agents (dialog, small)</div>
          <ModelPicker models={MODELS} value={sub} onValueChange={setSub} presentation="dialog" size="sm" />
        </div>
        <p className="text-[12.5px] text-muted-foreground">Numbers in this demo are illustrative. Pass your own from your provider or gateway.</p>
      </div>
      <div className="h-[460px] rounded-2xl border bg-popover p-2.5">
        <ModelList models={MODELS} value={inline} onValueChange={setInline} className="h-full" />
      </div>
    </div>
  );
}
