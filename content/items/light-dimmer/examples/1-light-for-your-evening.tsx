"use client";

import { useState } from "react";
import { LightDimmer } from "@/components/ui/some-uiux/light-dimmer/light-dimmer";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Light for your evening";

type Part = "drinks" | "dinner" | "music";
const PARTS: { value: Part; label: string; time: string }[] = [
  { value: "drinks", label: "Drinks", time: "18:30" },
  { value: "dinner", label: "Dinner", time: "19:30" },
  { value: "music", label: "Music", time: "22:00" },
];
const say = (v: number) => (v > 0 ? `${v}%` : "off");

/** A courtyard for hire: the guest sets the light for each part of the night, and the plan goes to the people who run it. */
export default function LightForYourEveningExample() {
  const [part, setPart] = useState<Part>("dinner");
  const [plan, setPlan] = useState<Record<Part, number>>({ drinks: 100, dinner: 55, music: 20 });
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-[680px] gap-3 py-2">
      <SegmentedControl aria-label="Part of the evening" className="justify-self-start" value={part} onValueChange={(v) => setPart(v as Part)} options={PARTS.map(({ value, label }) => ({ value, label }))} />
      <LightDimmer
        lit="/demo/rooms/courtyard-lit.webp"
        dark="/demo/rooms/courtyard-dark.webp"
        width={1400}
        height={931}
        alt="Brick courtyard with two bistro tables, an olive tree and a string of bulbs from wall to wall"
        label={`Bulbs and lantern from ${PARTS.find((p) => p.value === part)?.time}`}
        value={plan[part]}
        onValueChange={(v) => {
          setPlan({ ...plan, [part]: v });
          setSent(false);
        }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-3">
          <p className="min-w-0 flex-1 basis-56 text-[13.5px] text-muted-foreground tabular-nums" role="status">
            {sent ? "Sent. Ruben sets the dimmer for you on the night." : PARTS.map((p) => `${p.label} ${say(plan[p.value])}`).join(", ")}
          </p>
          <Button variant="secondary" onClick={() => setSent(true)}>
            Send with my booking
          </Button>
        </div>
      </LightDimmer>
    </div>
  );
}
