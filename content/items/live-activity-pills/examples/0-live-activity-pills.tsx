"use client";

import { useState } from "react";
import { LiveActivityWall, type LiveActivityWallVariant } from "@/components/ui/some-uiux/live-activity-pills/live-activity-wall";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Live Activity Pills";

const OFF = "bg-transparent text-muted-foreground dark:bg-transparent";

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function LiveActivityPillsExample() {
  const [variant, setVariant] = useState<LiveActivityWallVariant>("ambient");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className="py-4">
        <LiveActivityWall variant={variant} paused={paused} height={540} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Backdrop">
            <SegmentedControl
              aria-label="Backdrop"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as LiveActivityWallVariant)}
              options={[
                { value: "ambient", label: "Ambient" },
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} icon={paused ? <Check className="-ml-0.5" /> : undefined} className={paused ? PRESSED : OFF} onClick={() => setPaused((v) => !v)}>
            Paused
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
