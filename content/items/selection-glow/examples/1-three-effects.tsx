"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { SelectionGlow, type SelectionGlowEffect } from "@/components/ui/some-uiux/selection-glow/selection-glow";

export const title = "Three effects";

const PLACES: { effect: SelectionGlowEffect; name: string; text: string }[] = [
  { effect: "ember", name: "Ember", text: "The stove in the hut is lit from October. Wood is stacked by the door; please leave more than you burn." },
  { effect: "frost", name: "Frost", text: "Above the tree line the path freezes before sunset. Turn back by three and keep the cairns on your left." },
  { effect: "glint", name: "Glint", text: "On clear mornings the lake throws light on the ceiling. The two beds by the window wake up first." },
];

export default function ThreeEffectsExample() {
  return (
    <ul className="mx-auto grid w-full max-w-[60rem] gap-x-10 gap-y-9 py-4 md:grid-cols-3">
      {PLACES.map((p) => (
        <li key={p.effect} className="flex flex-col items-start">
          <SelectionGlow effect={p.effect}>
            <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{p.name}</h3>
            <p id={`su-demo-${p.effect}`} className="mt-2 text-pretty text-[15.5px] leading-[1.7]">
              {p.text}
            </p>
          </SelectionGlow>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            aria-label={`Select the ${p.name} text`}
            onClick={() => {
              const el = document.getElementById(`su-demo-${p.effect}`);
              if (el) getSelection()?.selectAllChildren(el);
            }}
          >
            Select it
          </Button>
        </li>
      ))}
    </ul>
  );
}
