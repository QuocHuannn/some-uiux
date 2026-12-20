"use client";

import { useState } from "react";
import { TurntableViewer } from "@/components/ui/some-uiux/turntable-viewer/turntable-viewer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { TEAPOT_FINISHES, TEAPOT_VIEWS } from "./0-turntable-viewer";

export const title = "Controlled finish in a narrow column";
export const flush = true;

export default function ControlledNarrowExample() {
  const [finish, setFinish] = useState("iron");
  return (
    <>
      <div className="mx-auto w-full max-w-[380px] px-3 py-8">
        <TurntableViewer
          product={{ name: "Rowan teapot", price: "$86", facts: [{ label: "Holds", value: "4 cups" }, { label: "Lead time", value: "2 weeks" }] }}
          finishes={TEAPOT_FINISHES}
          views={TEAPOT_VIEWS}
          finish={finish}
          onFinishChange={setFinish}
          spin={false}
          addLabel="Reserve this one"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Finish">
            <SegmentedControl aria-label="Finish" size="sm" value={finish} onValueChange={setFinish} options={TEAPOT_FINISHES.map((f) => ({ value: f.id, label: f.name }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
