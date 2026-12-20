"use client";

import { useState } from "react";
import { ArrowRight, Download } from "lucide-react";
import { MetallicButton } from "@/components/ui/some-uiux/metallic-button/metallic-button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Metallic button";
export const flush = true;

export default function MetallicButtonExample() {
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);
  return (
    <>
      <div className="grid place-items-center gap-6 px-4 py-12 sm:py-16">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <MetallicButton size="sm" paused={paused}>
            Small
          </MetallicButton>
          <MetallicButton paused={paused} iconRight={<ArrowRight />}>
            Continue
          </MetallicButton>
          <MetallicButton size="lg" paused={paused} loading={busy} icon={<Download />} onClick={() => setSaved((n) => n + 1)}>
            {busy ? "Preparing…" : "Download the kit"}
          </MetallicButton>
          <MetallicButton size="lg" paused={paused} aria-label="Download the kit" icon={<Download />} className="rounded-full" />
          <MetallicButton paused={paused} disabled>
            Sold out
          </MetallicButton>
        </div>
        <p aria-live="polite" className="text-[12.5px] text-muted-foreground tabular-nums">
          {saved ? `Downloads started: ${saved}` : "Hover or Tab to a button to catch the light."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rim">
            <Switch checked={paused} onCheckedChange={setPaused} label="Pause the drift" />
          </PanelRow>
          <PanelRow label="State">
            <Switch checked={busy} onCheckedChange={setBusy} label="Loading" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
