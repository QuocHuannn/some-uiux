"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WaveText, type WaveTextHandle } from "@/components/ui/some-uiux/wave-text/wave-text";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Text and triggers";

const TEXTS = {
  short: "Hi",
  long: "Every reply streams in, every tool call is logged, and every change can be undone before it ships.",
  emoji: "Ship it 🚀 together 👩🏽‍💻",
  rtl: "שלום עולם · مرحبا بالعالم",
};

export default function WaveTextTriggers() {
  const [sample, setSample] = useState<keyof typeof TEXTS>("long");
  const manual = useRef<WaveTextHandle>(null);
  const text = TEXTS[sample];

  return (
    <>
      <div className="mx-auto grid w-full max-w-[520px] gap-8 px-5 py-10">
        <section className="grid gap-1.5">
          <h3 className="text-[12.5px] text-muted-foreground">Hover and in view</h3>
          <WaveText text={text} as="p" variant="wave" className="text-[22px] leading-snug font-medium tracking-tight" />
        </section>
        <section className="grid gap-1.5">
          <h3 className="text-[12.5px] text-muted-foreground">Bounce on hover only, one colour</h3>
          <WaveText text={text} as="p" variant="bounce" trigger="hover" color="currentColor" amplitude={0.3} className="text-[22px] leading-snug font-medium tracking-tight" />
        </section>
        <section className="grid gap-2">
          <h3 className="text-[12.5px] text-muted-foreground">Manual: played from the middle</h3>
          <WaveText ref={manual} text={text} as="p" variant="scatter" trigger="manual" className="text-[22px] leading-snug font-medium tracking-tight" />
          <div>
            <Button variant="secondary" size="sm" onClick={() => manual.current?.play(Math.floor(text.length / 2))}>
              Play
            </Button>
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Text">
            <SegmentedControl
              aria-label="Text"
              size="sm"
              value={sample}
              onValueChange={(v) => setSample(v as keyof typeof TEXTS)}
              options={[
                { value: "long", label: "Long" },
                { value: "short", label: "Short" },
                { value: "emoji", label: "Emoji" },
                { value: "rtl", label: "RTL" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
