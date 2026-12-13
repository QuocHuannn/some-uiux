"use client";

import { useState } from "react";
import { FanStack } from "@/components/ui/some-uiux/fan-stack";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Fan Stack";
export const flush = true;

const CARDS = [
  { label: "Draft", from: "#6d7cf0", to: "#8a6448" },
  { label: "Research", from: "#4fc4a8", to: "#7a4d7a" },
  { label: "Build", from: "#f0a94a", to: "#4f6a9a" },
  { label: "Ship", from: "#4aa3f0", to: "#3a5ac0" },
  { label: "Review", from: "#ec6aa8", to: "#5048c0" },
];

export default function FanStackExample() {
  const [count, setCount] = useState("4");
  const [spread, setSpread] = useState(36);
  const [gap, setGap] = useState(48);
  const n = Number(count);
  // The top card is always "Review"; the others fill in behind it.
  const cards = [...CARDS.slice(0, n - 1), CARDS[4]];

  return (
    <>
      <div className="flex min-h-[416px] items-center justify-center px-4 py-12">
        <FanStack spread={spread} gap={gap} label="Recent runs" className="h-[226px] w-[160px]" cardClassName="border-white/40 dark:border-white/15">
          {cards.map((c) => (
            <div key={c.label} className="relative size-full" style={{ background: `linear-gradient(160deg, ${c.from}, ${c.to})` }}>
              <span className="absolute top-[17px] right-[17px] size-12 rounded-full bg-white/30" />
              <span className="absolute -bottom-[55px] -left-12 size-40 rounded-full bg-black/15" />
              <span className="absolute inset-x-3 bottom-[15px] rounded-md bg-black/25 px-2.5 py-1.5 text-xs font-medium text-white">{c.label}</span>
            </div>
          ))}
        </FanStack>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cards">
            <SegmentedControl aria-label="Cards" size="sm" value={count} onValueChange={setCount} options={["3", "4", "5"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Spread">
            <span className="-my-0.5 flex items-center gap-2.5">
              <Slider aria-label="Spread" size="sm" className="w-[160px]" min={0} max={80} value={spread} onValueChange={setSpread} formatValue={(v) => `${v}deg`} />
              <span className="text-[12.5px] tabular-nums text-muted-foreground">{spread}deg</span>
            </span>
          </PanelRow>
          <PanelRow label="Gap">
            <span className="-my-0.5 flex items-center gap-2.5">
              <Slider aria-label="Gap" size="sm" className="w-[160px]" min={0} max={104} value={gap} onValueChange={setGap} formatValue={(v) => `${v}px`} />
              <span className="text-[12.5px] tabular-nums text-muted-foreground">{gap}px</span>
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
