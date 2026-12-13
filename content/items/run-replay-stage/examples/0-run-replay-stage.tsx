"use client";

import { useRef, useState } from "react";
import { RunReplayStage } from "@/components/ui/some-uiux/run-replay-stage/run-replay-stage";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { RUN } from "../data";

export const title = "Run Replay Stage";
export const flush = true;

export default function RunReplayStageExample() {
  const frame = useRef<HTMLDivElement>(null);
  const [length, setLength] = useState<"3" | "2">("3");
  return (
    <>
      <div ref={frame} tabIndex={0} aria-label="Run replay demo, scrolls inside" className="h-[720px] w-full overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
        <RunReplayStage
          key={length}
          root={frame}
          viewHeight="720px"
          scrollLength={Number(length)}
          title="Watch it find the cause"
          description="A real run, step by step. Scroll inside this frame to move its clock, and say yes or no when it asks."
          run={RUN}
          className="px-6 pt-24"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scroll length">
            <SegmentedControl
              aria-label="Scroll length"
              size="sm"
              value={length}
              onValueChange={(v) => setLength(v as "3" | "2")}
              options={[
                { value: "3", label: "3 views" },
                { value: "2", label: "2 views" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
