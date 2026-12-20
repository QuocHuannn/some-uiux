"use client";

import { useState } from "react";
import { ModelTraining } from "@/components/ui/some-uiux/model-training/model-training";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Model Training";

export default function ModelTrainingExample() {
  const [short, setShort] = useState(false);
  return (
    <>
      <ModelTraining key={String(short)} className="mx-auto" accuracy={short ? 84.6 : 91.8} lossTo={short ? 0.38 : 0.21} epochs={short ? 6 : 20} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Run">
            <Switch checked={short} onCheckedChange={setShort} label="Stop after 6 epochs" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
