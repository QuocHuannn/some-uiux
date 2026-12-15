"use client";

import { useState } from "react";
import { GlassCard } from "@/components/ui/some-uiux/glass-card/glass-card";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glass Card";
export const flush = true;

const STATS = [
  { label: "Guests", value: "4" },
  { label: "Rooms", value: "2" },
  { label: "Reviews", value: "312" },
];

export default function GlassCardExample() {
  const [open, setOpen] = useState(false);
  const [tilt, setTilt] = useState("6");
  const [saved, setSaved] = useState(false);

  return (
    <>
      <div className="flex justify-center px-3 py-10 sm:px-6">
        <GlassCard
          className="max-w-[20rem]"
          image="/demo/workspace/window-light.webp"
          imageAlt="A bright room with a long table under tall windows"
          title="Window Loft"
          subtitle="Old town, by the river"
          aside={
            <span className="tabular-nums">
              €168<span className="text-[12px] font-normal text-foreground/70"> /night</span>
            </span>
          }
          open={open}
          onOpenChange={setOpen}
          tilt={Number(tilt)}
        >
          <p className="text-foreground/80">A top-floor flat with morning light, a shared roof terrace and a desk by the window. Hosted by Ana since 2019.</p>
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt className="text-[12px] text-foreground/70">{s.label}</dt>
                <dd className="text-[16px] font-semibold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex gap-2">
            <Button className="flex-1">Check dates</Button>
            <Button variant="secondary" aria-pressed={saved} onClick={() => setSaved((v) => !v)}>
              {saved ? "Saved" : "Save"}
            </Button>
          </div>
        </GlassCard>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open">
            <Switch checked={open} onCheckedChange={setOpen} aria-label="Open" />
          </PanelRow>
          <PanelRow label="Tilt">
            <SegmentedControl
              aria-label="Tilt"
              size="sm"
              value={tilt}
              onValueChange={setTilt}
              options={[
                { value: "0", label: "Off" },
                { value: "6", label: "6°" },
                { value: "12", label: "12°" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
