"use client";

import { useState } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { ModelSwitcher, type SwitcherModel, type ThinkingLevel } from "@/components/ui/some-uiux/model-switcher/model-switcher";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "In a composer";

const MODELS: SwitcherModel[] = [
  { id: "house-fast", name: "House Fast", provider: "house", blurb: "Short answers in a second", thinking: { levels: ["low", "medium"], default: "low" } },
  { id: "house-deep", name: "House Deep", provider: "house", blurb: "Plans and checks its work", thinking: { levels: ["medium", "high", "xhigh", "max"], default: "high" } },
  { id: "house-vision", name: "House Vision", provider: "house", blurb: "Reads screenshots and scans" },
  { id: "partner-long-context-research-edition", name: "Partner Long Context Research Edition", provider: "partner", blurb: "A deliberately long name that has to truncate in the pill", thinking: { levels: ["high", "max"], default: "high" } },
  { id: "partner-mini", name: "Partner Mini", provider: "partner", blurb: "Tiny and cheap" },
];

export default function ModelSwitcherComposer() {
  const [value, setValue] = useState("house-deep");
  const [thinking, setThinking] = useState<ThinkingLevel>("high");
  const [width, setWidth] = useState("wide");
  return (
    <>
      <div className={width === "wide" ? "w-full max-w-[520px]" : "w-full max-w-[300px]"}>
        <div className="rounded-[14px] bg-card p-3 shadow-[0_0_0_1px_var(--border)]">
          <p className="min-h-12 px-1 text-[14px] leading-6 text-muted-foreground">Ask about the release notes…</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" icon={<Paperclip />} aria-label="Attach a file" />
            <div className="min-w-0 flex-1">
              <ModelSwitcher
                className="items-start"
                models={MODELS}
                providers={[
                  { id: "house", name: "Built in" },
                  { id: "partner", name: "Partners" },
                ]}
                featured={["house-fast", "house-deep", "house-vision"]}
                value={value}
                onValueChange={setValue}
                thinking={thinking}
                onThinkingChange={setThinking}
                showSummary={false}
                align="start"
              />
            </div>
            <Button size="sm" icon={<ArrowUp />} aria-label="Send" />
          </div>
        </div>
        <p className="mt-2 text-[12.5px] text-muted-foreground tabular-nums">
          value: {value}, thinking: {MODELS.find((m) => m.id === value)?.thinking ? thinking : "none"}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Composer width">
            <SegmentedControl
              aria-label="Composer width"
              size="sm"
              value={width}
              onValueChange={setWidth}
              options={[
                { value: "wide", label: "Wide" },
                { value: "narrow", label: "Narrow" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
