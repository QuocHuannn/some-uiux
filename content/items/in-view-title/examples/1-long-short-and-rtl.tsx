"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { InViewTitle, type InViewTitleVariant } from "@/components/ui/some-uiux/in-view-title/in-view-title";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Long, short and RTL";

const TEXTS = {
  long: { text: "Agents that plan, run and review every change before it reaches production", lines: ["Agents that plan, run and review", "every change before it reaches production"] },
  short: { text: "Done", lines: ["Done"] },
  emoji: { text: "Ship faster 🚀 with fewer surprises 👩🏽‍💻", lines: ["Ship faster 🚀", "with fewer surprises 👩🏽‍💻"] },
  rtl: { text: "סוכנים שמתכננים ובודקים כל שינוי", lines: ["סוכנים שמתכננים", "ובודקים כל שינוי"] },
};
type Sample = keyof typeof TEXTS;

export default function InViewTitleSamples() {
  const [sample, setSample] = useState<Sample>("long");
  const [variant, setVariant] = useState<InViewTitleVariant>("word");
  const [run, setRun] = useState(0);
  const [reveal, setReveal] = useState("once");
  const { text, lines } = TEXTS[sample];

  return (
    <>
      <div className="mx-auto grid w-full max-w-[520px] gap-4 px-5 py-12">
        <InViewTitle key={`${sample}-${variant}-${run}-${reveal}`} text={text} lines={lines} variant={variant} once={reveal === "once"} as="h3" className="text-[28px] leading-tight font-semibold tracking-tight text-balance" />
        <p className="text-[14px] text-muted-foreground">Wraps between words like plain text; right-to-left titles keep their order and the wipe starts from their side.</p>
        <div>
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Text">
            <SegmentedControl
              aria-label="Text"
              size="sm"
              value={sample}
              onValueChange={(v) => setSample(v as Sample)}
              options={[
                { value: "long", label: "Long" },
                { value: "short", label: "Short" },
                { value: "emoji", label: "Emoji" },
                { value: "rtl", label: "RTL" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Reveal">
            <SegmentedControl
              aria-label="Reveal"
              size="sm"
              value={reveal}
              onValueChange={setReveal}
              options={[
                { value: "once", label: "Once" },
                { value: "every", label: "Every entry" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as InViewTitleVariant)}
              options={[
                { value: "blur", label: "Blur" },
                { value: "word", label: "Words" },
                { value: "line", label: "Lines" },
                { value: "tracking", label: "Tracking" },
                { value: "wipe", label: "Wipe" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
