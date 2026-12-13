"use client";

import { useRef, useState } from "react";
import { ReleasePath } from "@/components/ui/some-uiux/blocks/marketing/release-path";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { RELEASES, TEAMS } from "../data";

export const title = "Release Path";
export const flush = true;

export default function ReleasePathExample() {
  const frame = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState<"5" | "3">("5");
  const [counter, setCounter] = useState(true);
  const entries = count === "5" ? RELEASES : RELEASES.slice(2);
  const values = count === "5" ? TEAMS : TEAMS.slice(2);
  return (
    <>
      <div ref={frame} tabIndex={0} aria-label="Release path demo, scrolls inside" className="h-[640px] w-full overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
        <ReleasePath
          key={count}
          root={frame}
          viewHeight="640px"
          title={count === "5" ? "Five releases, one line" : "Three releases, one line"}
          description="What shipped since spring, in the order it shipped. Scroll inside this frame."
          entries={entries}
          metric={counter ? { label: "Teams on 2.x", values, format: (n) => n.toLocaleString("en-US") } : undefined}
          className="px-6"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Releases">
            <SegmentedControl
              aria-label="Releases"
              size="sm"
              value={count}
              onValueChange={(v) => setCount(v as "5" | "3")}
              options={[
                { value: "5", label: "Five" },
                { value: "3", label: "Three" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Metric">
            <Button variant="secondary" size="sm" aria-pressed={counter} className={counter ? PRESSED : UNPRESSED} onClick={() => setCounter((v) => !v)}>
              Counter
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
