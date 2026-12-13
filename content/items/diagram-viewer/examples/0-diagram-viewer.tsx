"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DiagramViewer } from "@/components/ui/some-uiux/diagram-viewer/diagram-viewer";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { FlowSvg, SMALL_EDGES, SMALL_NODES, WIDE_EDGES, WIDE_NODES } from "./_flow";

export const title = "Diagram Viewer";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function DiagramViewerExample() {
  const [which, setWhich] = useState<"wide" | "small">("wide");
  const [full, setFull] = useState(true);
  const [copy, setCopy] = useState(true);
  const label = which === "wide" ? "Release flow" : "Doc review flow";
  return (
    <>
      <div className="mx-auto w-full max-w-[680px] py-6">
        <DiagramViewer key={which} label={label} fullScreen={full} copy={copy}>
          {which === "wide" ? <FlowSvg label="release" nodes={WIDE_NODES} edges={WIDE_EDGES} /> : <FlowSvg label="review" nodes={SMALL_NODES} edges={SMALL_EDGES} />}
        </DiagramViewer>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Diagram">
            <SegmentedControl aria-label="Diagram" size="sm" value={which} onValueChange={(v) => setWhich(v as "wide" | "small")} options={[{ value: "wide", label: "Wide flow" }, { value: "small", label: "Small" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={full ? <Check /> : undefined} className={full ? PRESSED : UNPRESSED} aria-pressed={full} onClick={() => setFull(!full)}>
            Full screen
          </Button>
          <Button variant="secondary" size="sm" icon={copy ? <Check /> : undefined} className={copy ? PRESSED : UNPRESSED} aria-pressed={copy} onClick={() => setCopy(!copy)}>
            Copy SVG
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
