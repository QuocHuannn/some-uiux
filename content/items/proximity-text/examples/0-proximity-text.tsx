"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ProximityText, type ProximityFalloff, type ProximityTextHandle } from "@/components/ui/some-uiux/proximity-text/proximity-text";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Proximity Text";

export default function ProximityTextExample() {
  const [falloff, setFalloff] = useState<ProximityFalloff>("linear");
  const [tint, setTint] = useState(false);
  const text = useRef<ProximityTextHandle>(null);

  return (
    <>
      <div className="flex flex-col items-center gap-5 px-5 py-14 text-center">
        <ProximityText
          ref={text}
          as="h3"
          text="Type that leans in when you come close"
          falloff={falloff}
          from={300}
          to={850}
          tint={tint ? "var(--primary)" : undefined}
          className="max-w-[16ch] text-[36px] leading-[1.1] tracking-tight sm:text-[52px]"
        />
        <p className="max-w-[40ch] text-[14px] text-muted-foreground">Move the pointer over the headline, or drag a finger along it. Each letter thickens by how close it is.</p>
        <Button variant="secondary" size="sm" onClick={() => text.current?.sweep()}>
          Sweep across
        </Button>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Falloff">
            <SegmentedControl
              aria-label="Falloff"
              size="sm"
              value={falloff}
              onValueChange={(v) => setFalloff(v as ProximityFalloff)}
              options={[
                { value: "linear", label: "Linear" },
                { value: "exponential", label: "Tight" },
                { value: "gaussian", label: "Soft" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tint">
            <Switch checked={tint} onCheckedChange={setTint} label="Lean toward the accent" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
