"use client";

import { useState } from "react";
import { ModelSwitcher } from "@/components/ui/some-uiux/model-switcher/model-switcher";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Model Switcher";

export default function ModelSwitcherExample() {
  const [summary, setSummary] = useState(true);
  return (
    <>
      <div className="flex min-h-[280px] w-full items-start justify-center pt-6">
        <ModelSwitcher showSummary={summary} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Summary">
            <Switch checked={summary} onCheckedChange={setSummary} label="Show the details under the pill" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
