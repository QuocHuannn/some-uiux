"use client";

import { useState } from "react";
import { SecurityCheckpoint, type CheckpointLane } from "@/components/ui/some-uiux/security-checkpoint/security-checkpoint";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Security Checkpoint";
export const flush = true;

const TRAFFIC: Record<string, CheckpointLane[]> = {
  mixed: ["allow", "block", "allow", "block", "allow", "block"],
  calm: ["allow", "allow", "block", "allow", "allow", "allow"],
  attack: ["block", "block", "allow", "block", "block", "block"],
};

const COLOURS = [
  { value: undefined, label: "Accent", swatch: "var(--su-accent, #6366f1)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "#0ea5e9", label: "Sky", swatch: "#0ea5e9" },
];

export default function SecurityCheckpointExample() {
  const [traffic, setTraffic] = useState("mixed");
  const [speed, setSpeed] = useState("1");
  const [colour, setColour] = useState(0);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-border bg-card dark:[background:color-mix(in_srgb,var(--card)_78%,#000)]">
          <div className="border-b border-border bg-muted/40">
            <SecurityCheckpoint lanes={TRAFFIC[traffic]} speed={Number(speed)} color={COLOURS[colour].value} paused={paused} />
          </div>
          <div className="px-5 pt-4 pb-5">
            <h3 className="text-[14.5px] font-semibold text-foreground">Stop bad prompts at the door</h3>
            <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">Injection attempts and leaked secrets are caught before they reach a model. Everything else goes straight through.</p>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Traffic">
            <SegmentedControl aria-label="Traffic" size="sm" value={traffic} onValueChange={setTraffic} options={[{ value: "calm", label: "Calm" }, { value: "mixed", label: "Mixed" }, { value: "attack", label: "Under attack" }]} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={[{ value: "0.5", label: "0.5×" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }]} />
          </PanelRow>
          <PanelRow label="Colour">
            <div role="radiogroup" aria-label="Colour" className="flex items-center gap-3.5 py-[3px] pl-1">
              {COLOURS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  role="radio"
                  aria-checked={colour === i}
                  aria-label={c.label}
                  onClick={() => setColour(i)}
                  className="size-5 rounded-full outline-offset-[3px] aria-checked:outline-2 aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch }}
                />
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
