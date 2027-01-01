"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { GooShare } from "@/components/ui/some-uiux/goo-share/goo-share";

export const title = "Votes come in";

const CAKES = [
  { key: "plum", label: "Plum and rye", color: "color-mix(in oklch, var(--chart-1), var(--chart-5))" },
  { key: "lemon", label: "Lemon curd", color: "var(--chart-4)" },
  { key: "pistachio", label: "Pistachio", color: "var(--chart-3)" },
];

/** It starts empty: the first vote is a whole drop, and each one after that takes its share from the others. */
export default function VotesComeInExample() {
  const [votes, setVotes] = useState<Record<string, number>>({});
  return (
    <section className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card p-4 sm:p-5">
      <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Which cake for Sunday?</h3>
      <GooShare data={CAKES.map((c) => ({ ...c, value: votes[c.key] ?? 0 }))} label="Votes by cake" empty="Nobody has voted yet" className="my-2" stageClassName="h-64 @[560px]:h-64" />
      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        {CAKES.map((c) => (
          <Button key={c.key} size="sm" variant="secondary" onClick={() => setVotes((v) => ({ ...v, [c.key]: (v[c.key] ?? 0) + 1 }))}>
            {c.label}
          </Button>
        ))}
        <Button size="sm" variant="ghost" className="ms-auto" onClick={() => setVotes({})}>
          Start again
        </Button>
      </div>
    </section>
  );
}
