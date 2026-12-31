"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { SurfaceTransition } from "@/components/ui/some-uiux/surface-transition/surface-transition";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Change it midway";
export const flush = true;

const MENU = {
  Mon: [
    ["Leek and potato soup", "With rye toast"],
    ["Baked trout", "Dill, new potatoes"],
    ["Plum cake", "Still warm at one"],
  ],
  Tue: [
    ["Tomato salad", "Basil, good oil"],
    ["Mushroom risotto", "Made to order"],
  ],
  Wed: [
    ["Carrot soup", "Ginger, coriander"],
    ["Chicken pie", "Peas on the side"],
    ["Bean stew", "Vegan"],
    ["Rice pudding", "Cinnamon"],
  ],
} as const;
type Day = keyof typeof MENU;

export default function ChangeMidway() {
  const [day, setDay] = useState<Day>("Mon");
  const [slow, setSlow] = useState(false);
  const [done, setDone] = useState<string>("Mon");
  return (
    <>
      <div className="flex min-h-[27rem] flex-col items-center gap-4 px-4 py-10">
        <SegmentedControl aria-label="Day" value={day} onValueChange={(v) => setDay(v as Day)} options={(Object.keys(MENU) as Day[]).map((d) => ({ value: d, label: d }))} />
        <SurfaceTransition
          transitionKey={day}
          variant="dither"
          origin="left"
          color="primary"
          grain={4}
          duration={slow ? 3200 : undefined}
          onDone={(k) => setDone(String(k))}
          className="w-full max-w-[340px] rounded-2xl border bg-card"
        >
          <ul className="divide-y px-5 py-2">
            {MENU[day].map(([dish, note]) => (
              <li key={dish} className="py-3">
                <p className="text-[15px] font-medium">{dish}</p>
                <p className="text-[13px] text-muted-foreground">{note}</p>
              </li>
            ))}
          </ul>
        </SurfaceTransition>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Slow, to interrupt it">
            <Switch checked={slow} onCheckedChange={setSlow} aria-label="Slow" />
          </PanelRow>
          <PanelRow label="onDone">
            <span className="text-[13px] text-muted-foreground">{done}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
