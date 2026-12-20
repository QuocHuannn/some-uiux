"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { TextAlongPath, type PathShape } from "@/components/ui/some-uiux/text-along-path/text-along-path";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Text Along Path";

type Motion = "loop" | "scroll" | "none";

const WIDTH: Record<PathShape, string> = { wave: "max-w-[640px]", arch: "max-w-[560px]", ring: "max-w-[280px]" };

export default function TextAlongPathExample() {
  const [shape, setShape] = useState<PathShape>("wave");
  const [motion, setMotion] = useState<Motion>("loop");
  const [paused, setPaused] = useState(false);
  const [showPath, setShowPath] = useState(false);

  return (
    <>
      <div className="flex flex-col items-center gap-6 px-5 py-12">
        <TextAlongPath
          text="Tide tables, ferry times and the long way home"
          shape={shape}
          motion={motion}
          paused={paused}
          showPath={showPath}
          textClassName="font-semibold tracking-tight"
          className={WIDTH[shape]}
        />
        {motion === "loop" && (
          <Button variant="secondary" size="sm" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? "Play" : "Pause"}
          </Button>
        )}
        {motion === "scroll" && <p className="text-[13px] text-muted-foreground">Scroll the page: the words travel with it.</p>}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as PathShape)}
              options={[
                { value: "wave", label: "Wave" },
                { value: "arch", label: "Arch" },
                { value: "ring", label: "Ring" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={motion}
              onValueChange={(v) => setMotion(v as Motion)}
              options={[
                { value: "loop", label: "Loop" },
                { value: "scroll", label: "Scroll" },
                { value: "none", label: "Still" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Path">
            <Switch checked={showPath} onCheckedChange={setShowPath} label="Show the curve" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
