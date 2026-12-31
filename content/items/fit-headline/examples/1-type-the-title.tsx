"use client";

import { useState } from "react";
import { FitHeadline } from "@/components/ui/some-uiux/fit-headline/fit-headline";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Type the title";

export default function TypeTheTitleExample() {
  const [text, setText] = useState("Letters from the lighthouse");
  const [lines, setLines] = useState("2");
  const [fit, setFit] = useState<"block" | "line">("line");
  return (
    <>
      <div className="mx-auto grid w-full max-w-xl gap-5 py-4 sm:py-6">
        <article aria-label="Cover" className="relative isolate flex min-h-[380px] flex-col overflow-hidden rounded-2xl p-5 text-white sm:p-7">
          {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
          <img src="/demo/workspace/bridge-dusk.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-linear-to-b from-slate-950/70 via-slate-950/30 to-slate-950/70" />
          <FitHeadline as="h3" lines={Number(lines)} fit={fit} leading={0.92} max={200}>
            {text.trim() || "Untitled"}
          </FitHeadline>
          <p className="mt-4 text-[14px] text-white/85">A serial in nine parts, read aloud every Sunday evening.</p>
          <p className="mt-auto pt-6 text-[13px] text-white/75">Part three</p>
        </article>
        <label className="grid gap-1.5 text-[13px] font-medium">
          Title
          <Input value={text} maxLength={60} onChange={(e) => setText(e.target.value)} />
        </label>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Lines">
            <SegmentedControl aria-label="Lines" size="sm" value={lines} onValueChange={setLines} options={["1", "2", "3"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Fill the width">
            <SegmentedControl
              aria-label="Fill the width"
              size="sm"
              value={fit}
              onValueChange={(v) => setFit(v as "block" | "line")}
              options={[
                { value: "line", label: "Every line" },
                { value: "block", label: "Longest line" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
