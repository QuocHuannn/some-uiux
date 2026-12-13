"use client";

import { useState } from "react";
import { InlineObjectHeadline } from "@/components/ui/some-uiux/blocks/marketing/inline-object-headline";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { Egg, Garlic, Lemon } from "../art";

export const title = "Inline Object Headline";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5 size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const PANTRY = [
  { id: "lemon", label: "Lemon", node: <Lemon />, tilt: -6 },
  { id: "eggs", label: "Eggs", node: <Egg />, tilt: 5 },
  { id: "garlic", label: "Garlic", node: <Garlic />, tilt: -3 },
] as const;

export default function InlineObjectHeadlineExample() {
  const [pressable, setPressable] = useState(true);
  const [have, setHave] = useState<string[]>(["lemon", "eggs"]);
  const [run, setRun] = useState(0);

  const object = (i: number) => {
    const item = PANTRY[i]!;
    return {
      node: item.node,
      label: item.label,
      tilt: item.tilt,
      ...(pressable ? { pressed: have.includes(item.id), onPress: () => setHave((h) => (h.includes(item.id) ? h.filter((x) => x !== item.id) : [...h, item.id])) } : {}),
    };
  };
  const names = PANTRY.filter((p) => have.includes(p.id)).map((p) => p.label);

  return (
    <div className="flex w-full flex-col items-center gap-5 py-6 text-center">
      <InlineObjectHeadline
        key={run}
        as="h2"
        className="max-w-[13ch] text-[2.5rem] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-6xl"
        parts={["Cook what is", object(0), "already in", object(1), "the fridge", object(2)]}
      />
      {pressable && <p className="text-sm text-muted-foreground" aria-live="polite">{names.length ? `You have: ${names.join(", ")}` : "Tap what you have"}</p>}
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" aria-pressed={pressable} icon={pressable ? <Check /> : undefined} className={pressable ? PRESSED : UNPRESSED} onClick={() => setPressable((v) => !v)}>
            Pressable objects
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Replay pop
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
