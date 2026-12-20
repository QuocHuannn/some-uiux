"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { IconPicker, IconPickerPanel, type IconEntry } from "@/components/ui/some-uiux/icon-picker/icon-picker";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { Bug, Flame, Gauge, Lightbulb, LifeBuoy, Paintbrush, ShieldAlert, Sparkles, Wrench } from "lucide-react";

export const title = "Own set and inline";

// A label set for an issue tracker: own names, own groups, own search words.
const LABELS: IconEntry[] = [
  { name: "bug", label: "Bug", group: "Problems", tags: ["defect", "broken", "error"], icon: Bug },
  { name: "incident", label: "Incident", group: "Problems", tags: ["outage", "fire", "urgent"], icon: Flame },
  { name: "security", label: "Security", group: "Problems", tags: ["vulnerability", "cve"], icon: ShieldAlert },
  { name: "performance", label: "Performance", group: "Problems", tags: ["slow", "latency", "speed"], icon: Gauge },
  { name: "feature", label: "Feature", group: "Work", tags: ["new", "request"], icon: Sparkles },
  { name: "idea", label: "Idea", group: "Work", tags: ["proposal", "suggestion"], icon: Lightbulb },
  { name: "design", label: "Design", group: "Work", tags: ["ui", "visual"], icon: Paintbrush },
  { name: "chore", label: "Chore", group: "Work", tags: ["maintenance", "cleanup"], icon: Wrench },
  { name: "support", label: "Support", group: "Work", tags: ["help", "customer"], icon: LifeBuoy },
];

export default function OwnSetExample() {
  const [layout, setLayout] = useState("field");
  const [state, setState] = useState("default");
  const [label, setLabel] = useState<string | null>(null);
  const [inline, setInline] = useState<string | null>("zap");
  return (
    <>
      <div className="mx-auto grid w-full max-w-md justify-items-center gap-3 p-4 sm:p-5">
        {layout === "field" ? (
          <div className="grid w-full gap-3">
            <FormField label="Label" required error={state === "invalid" && !label ? "Pick a label so the issue lands in the right queue." : undefined} disabled={state === "disabled"}>
              <IconPicker icons={LABELS} value={label} onValueChange={setLabel} placeholder="Choose a label" height={168} className="w-full" />
            </FormField>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-popover shadow-sm">
            <IconPickerPanel value={inline} onSelect={setInline} onClear={() => setInline(null)} height={232} />
          </div>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={layout} onValueChange={setLayout} options={[{ value: "field", label: "Field, own set" }, { value: "inline", label: "Inline panel" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={[{ value: "default", label: "Default" }, { value: "invalid", label: "Invalid" }, { value: "disabled", label: "Disabled" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
