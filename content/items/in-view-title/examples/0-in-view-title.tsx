"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { InViewTitle, type InViewTitleVariant } from "@/components/ui/some-uiux/in-view-title/in-view-title";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "In-View Title";

const NOTE: Record<InViewTitleVariant, string> = {
  blur: "Words sharpen into place one after another.",
  word: "Each word rises out of its own clip.",
  line: "Lines rise out of a clip, one beat apart.",
  tracking: "Tight letters open to their natural spacing.",
  wipe: "A soft edge uncovers the title from the start.",
};

const Replay = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 8a5 5 0 1 0 1.46-3.54" />
    <path d="M3 2.5v3h3" />
  </svg>
);

export default function InViewTitleExample() {
  const [variant, setVariant] = useState<InViewTitleVariant>("blur");
  const [run, setRun] = useState(0);

  return (
    <>
      <div className="mx-auto grid w-full max-w-[520px] gap-4 px-5 py-14">
        {/* A new key remounts the title, so it reveals again. */}
        <InViewTitle
          key={`${variant}-${run}`}
          text="Make progress visible"
          variant={variant}
          lines={["Make progress", "visible"]}
          className="text-[34px] leading-tight font-semibold tracking-tight sm:text-[40px]"
        />
        <p className="text-[14px] text-muted-foreground">{NOTE[variant]}</p>
        <div>
          <Button variant="secondary" size="sm" icon={<Replay />} onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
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
