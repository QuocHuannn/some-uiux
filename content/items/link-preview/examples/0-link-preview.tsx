"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LinkPreview } from "@/components/ui/some-uiux/link-preview/link-preview";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Link Preview";

type State = "loaded" | "loading" | "plain";

export default function LinkPreviewExample() {
  const [layout, setLayout] = useState<"card" | "compact">("card");
  const [state, setState] = useState<State>("loaded");
  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Any good guide on working from home?</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">This one is short and practical. It covers light, noise and when to stop for the day.</p>
        <LinkPreview
          href="https://www.example.com/guides/remote-work"
          title="A calm place to work: a short guide to working from home"
          description="Light, sound, a chair you can sit in for hours, and the habits that make the day end on time."
          image={state === "plain" ? undefined : "/demo/workspace/window-light.webp"}
          imageAlt="A wooden desk by a tall window"
          layout={layout}
          loading={state === "loading"}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as "card" | "compact")}
              options={[
                { value: "card", label: "Card" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => setState(v as State)}
              options={[
                { value: "loaded", label: "Loaded" },
                { value: "loading", label: "Loading" },
                { value: "plain", label: "No picture" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
