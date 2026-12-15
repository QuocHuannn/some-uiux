"use client";

import { useState } from "react";
import { SlopeChart } from "@/components/ui/some-uiux/slope-chart/slope-chart";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Focus from a list";

const MODELS = [
  { key: "large", label: "Large model", start: 1840, end: 1210 },
  { key: "medium", label: "Medium model", start: 920, end: 870 },
  { key: "small", label: "Small model", start: 410, end: 520 },
  { key: "reasoning", label: "Reasoning model", start: 4300, end: 3150 },
  { key: "embed", label: "Embeddings", start: 120, end: 95 },
];
const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`);

/** activeKey is controlled: the chips and the chart share one focus, and the chips also pick the highlighted line. */
export default function FocusFromAListExample() {
  const [focus, setFocus] = useState<string | null>(null);
  const [story, setStory] = useState("reasoning");
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Highlight a model">
        {MODELS.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={story === m.key}
            onClick={() => setStory(m.key)}
            onPointerEnter={() => setFocus(m.key)}
            onPointerLeave={() => setFocus(null)}
            onFocus={() => setFocus(m.key)}
            onBlur={() => setFocus(null)}
            className={cn(
              "h-7 cursor-pointer rounded-full border px-2.5 text-[12.5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              story === m.key ? "border-foreground/40 bg-muted text-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <SlopeChart data={MODELS} label="Median latency by model" startLabel="Before caching" endLabel="After caching" format={ms} formatChange={(c) => `${c <= 0 ? "\u2212" : "+"}${ms(Math.abs(c))}`} highlightKey={story} activeKey={focus} onActiveChange={setFocus} ranks={false} />
    </div>
  );
}
