"use client";

import { useState } from "react";
import { GooShare, type GooShareItem } from "@/components/ui/some-uiux/goo-share/goo-share";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Any shares";

const named = (names: string[], values: number[]): GooShareItem[] => names.map((label, i) => ({ key: label, label, value: values[i] ?? 0 }));

const ROOMS = ["Reading room", "Workshop", "Kitchen", "Garden", "Stage", "Darkroom", "Attic", "Cellar", "Porch", "Boat shed"];
const CASES: Record<string, GooShareItem[]> = {
  tiny: named(ROOMS.slice(0, 4), [962, 31, 5, 2]),
  one: named(ROOMS.slice(0, 1), [480]),
  equal: named(ROOMS.slice(0, 2), [240, 240]),
  eight: named(ROOMS.slice(0, 8), [210, 164, 130, 98, 74, 52, 31, 18]),
  ten: named(ROOMS, [210, 164, 130, 98, 74, 52, 31, 18, 12, 9]),
  none: [],
};
const OPTIONS = [
  { value: "eight", label: "Eight" },
  { value: "ten", label: "Ten" },
  { value: "tiny", label: "Tiny ones" },
  { value: "equal", label: "Equal" },
  { value: "one", label: "Only one" },
  { value: "none", label: "None" },
];

export default function AnySharesExample() {
  const [kind, setKind] = useState("eight");
  const [german, setGerman] = useState(false);
  return (
    <>
      <div className="mx-auto w-full max-w-[680px]">
        <GooShare data={CASES[kind] ?? []} label="Hours booked by room" unit="h" decimals={1} locale={german ? "de-DE" : "en-GB"} empty="Nothing is booked" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Parts">
            <SegmentedControl aria-label="Parts" size="sm" value={kind} onValueChange={(v) => setKind(v)} options={OPTIONS} />
          </PanelRow>
          <PanelRow label="German numbers">
            <Switch aria-label="German numbers" checked={german} onCheckedChange={setGerman} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
