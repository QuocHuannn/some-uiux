"use client";

import { useState } from "react";
import { OfficesMap, sampleOffices } from "@/components/ui/some-uiux/offices-map/offices-map";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Controlled";

const THREE = sampleOffices.filter((o) => ["bogota", "nairobi", "auckland"].includes(o.id));

export default function ControlledExample() {
  const [set, setSet] = useState("six");
  const [hours, setHours] = useState("office");
  const [arcs, setArcs] = useState("on");
  const [active, setActive] = useState<string | null>("nairobi");
  const offices = set === "six" ? sampleOffices : THREE;
  return (
    <>
      <OfficesMap
        className="mx-auto max-w-[980px] px-1 py-4"
        title="Studios"
        description={set === "six" ? "All six studios." : "Three studios, each on its own continent."}
        offices={offices}
        activeOfficeId={active}
        onActiveOfficeChange={setActive}
        workingHours={hours === "office" ? [9, 18] : [0, 24]}
        autoplay={arcs === "on"}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Studios">
            <SegmentedControl size="sm" aria-label="Studios" value={set} onValueChange={setSet} options={[{ value: "six", label: "Six" }, { value: "three", label: "Three" }]} />
          </PanelRow>
          <PanelRow label="Hours">
            <SegmentedControl size="sm" aria-label="Hours" value={hours} onValueChange={setHours} options={[{ value: "office", label: "9 to 18" }, { value: "always", label: "All day" }]} />
          </PanelRow>
          <PanelRow label="Arcs">
            <SegmentedControl size="sm" aria-label="Arcs" value={arcs} onValueChange={setArcs} options={[{ value: "on", label: "Autoplay" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="Active">
            <span className="truncate font-mono text-xs text-muted-foreground">activeOfficeId: {active === null ? "null" : `"${active}"`}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
