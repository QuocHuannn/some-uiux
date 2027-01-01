"use client";

import { useState } from "react";
import { ProwlingLetters } from "@/components/ui/some-uiux/prowling-letters/prowling-letters";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "A short name";
export const flush = true;

const NAMES = { tea: "Sương Mai", press: "Nº 27 Press", day: "Açaí & Ör" } as const;
type Name = keyof typeof NAMES;
type Side = "start" | "center" | "end";

/** A name on coloured paper, with the marks its language needs. */
export default function ShortNameExample() {
  const [name, setName] = useState<Name>("tea");
  const [side, setSide] = useState<Side>("end");
  const [moves, setMoves] = useState(true);
  return (
    <div>
      <div className="grid min-h-[19rem] place-items-center overflow-hidden bg-[color-mix(in_oklab,var(--chart-3)_34%,var(--background))] px-6 pt-6 pb-10 text-center">
        <ProwlingLetters
          side={side}
          active={moves}
          colors={{ letters: "color-mix(in oklab, var(--chart-3) 22%, var(--foreground))", plumage: "color-mix(in oklab, var(--chart-3) 88%, black)", beak: "var(--chart-5)" }}
          className="w-full text-[clamp(3.5rem,15vw,8.5rem)] leading-[1.1] font-black tracking-[-0.03em]"
        >
          {NAMES[name]}
        </ProwlingLetters>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t px-4 py-4">
        <SegmentedControl
          aria-label="Name"
          value={name}
          onValueChange={(v) => setName(v as Name)}
          options={[
            { value: "tea", label: "Tea house" },
            { value: "press", label: "Press" },
            { value: "day", label: "Café" },
          ]}
        />
        <SegmentedControl
          aria-label="Side"
          value={side}
          onValueChange={(v) => setSide(v as Side)}
          options={[
            { value: "start", label: "Start" },
            { value: "center", label: "Centre" },
            { value: "end", label: "End" },
          ]}
        />
        <Switch checked={moves} onCheckedChange={setMoves} label="Moves" />
      </div>
    </div>
  );
}
