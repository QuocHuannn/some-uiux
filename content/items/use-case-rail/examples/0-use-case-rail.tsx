"use client";

import { useState } from "react";
import { Baby, Clock, Leaf, MilkOff, Users, Wheat } from "lucide-react";
import { UseCaseRail } from "@/components/ui/some-uiux/blocks/marketing/use-case-rail";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Use Case Rail";

const CASES = [
  { id: "quick", label: "Two of us, 20 minutes", icon: <Clock />, ask: "Something quick for two?", answer: "Lemon spaghetti in 18 minutes. Everything is already in your kitchen.", uses: ["Spaghetti", "Lemon", "Parmesan"] },
  { id: "six", label: "Feeding six", icon: <Users />, ask: "Dinner for six on a Tuesday?", answer: "One-tray chicken thighs with potatoes. Scale it by two and it still fits the oven.", uses: ["Chicken thighs", "Potatoes", "Thyme"] },
  { id: "rice", label: "Nothing but rice", icon: <Wheat />, ask: "Only rice and a few eggs?", answer: "Egg fried rice with the frozen peas at the back of the freezer. 15 minutes.", uses: ["Rice", "Eggs", "Peas"] },
  { id: "lunch", label: "Lunchbox prep", icon: <Baby />, ask: "Lunches for the week ahead?", answer: "A pasta salad that keeps four days, plus two swaps for the picky one.", uses: ["Fusilli", "Cucumber", "Feta"] },
  { id: "dairy", label: "No dairy tonight", icon: <MilkOff />, ask: "A guest who skips dairy?", answer: "Coconut dal with flatbread. Nobody misses the cream.", uses: ["Red lentils", "Coconut milk", "Ginger"] },
  { id: "spinach", label: "Use the spinach first", icon: <Leaf />, ask: "Spinach that wilts tomorrow?", answer: "Spinach and white bean stew. The whole bag goes in.", uses: ["Spinach", "White beans", "Garlic"] },
];

export default function UseCaseRailExample() {
  const [variant, setVariant] = useState<"soft" | "outline">("soft");
  return (
    <div className="w-full py-4">
      <UseCaseRail items={CASES} variant={variant} label="Cooking situations" panelClassName="mx-auto mt-6 max-w-lg">
        {(item) => {
          const c = CASES.find((x) => x.id === item.id)!;
          return (
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <p className="text-sm text-muted-foreground">{c.ask}</p>
              <p className="mt-2 text-lg leading-snug font-medium text-foreground">{c.answer}</p>
              <p className="mt-4 text-xs text-muted-foreground">{c.uses.join(" · ")}</p>
            </div>
          );
        }}
      </UseCaseRail>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Chips">
            <SegmentedControl
              aria-label="Chips"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "soft" | "outline")}
              options={[
                { value: "soft", label: "Soft" },
                { value: "outline", label: "Outline" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
