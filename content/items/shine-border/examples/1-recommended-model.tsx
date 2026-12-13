"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ShineBorder } from "@/components/ui/some-uiux/shine-border";
import { ExamplePanel } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Recommended model";
export const flush = true;

const Mark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4.5 text-[#5b5bd6] dark:text-[#9b9cf0]">
    <path d="M2.5 13.5 8 2.5l5.5 11M5 9h6" />
  </svg>
);

const MODELS = [
  { id: "atlas-5", name: "Atlas 5", blurb: "Best balance of speed and quality for tool use", price: "$3 / M tokens", recommended: true },
  { id: "atlas-mini-5", name: "Atlas Mini 5", blurb: "Fastest, for short replies", price: "$0.80 / M tokens" },
  { id: "atlas-max-5", name: "Atlas Max 5", blurb: "Deepest reasoning, slower", price: "$15 / M tokens" },
];

export default function RecommendedModelExample() {
  const [model, setModel] = useState("atlas-5");
  const [replay, setReplay] = useState(0);

  return (
    <>
      <div className="flex justify-center px-4 py-14">
        <div role="radiogroup" aria-label="Model" className="flex w-full max-w-[448px] flex-col gap-2">
          {MODELS.map((m) => {
            const on = model === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setModel(m.id)}
                className={cn("relative flex items-center gap-3 rounded-[12px] border bg-card px-4 py-3 text-left", focusRing)}
              >
                {m.recommended && <ShineBorder mode="once" replayKey={replay} rest={0.35} />}
                <span className="grid size-8 shrink-0 place-items-center rounded-[8px] border bg-background">
                  <Mark />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[14px] font-medium">
                    {m.name}
                    {m.recommended && <span className="text-[12.5px] font-semibold text-indigo-600 dark:text-indigo-400">Recommended</span>}
                  </span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">{m.blurb}</span>
                </span>
                <span className="shrink-0 text-[12.5px] tabular-nums text-muted-foreground">{m.price}</span>
                <span
                  aria-hidden="true"
                  className={cn("grid size-4 shrink-0 place-items-center rounded-full border", on ? "border-foreground bg-foreground" : "border-muted-foreground/40")}
                >
                  {on && <span className="size-1.5 rounded-full bg-background" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setReplay((n) => n + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
