"use client";

import { useState } from "react";
import { PageCurl } from "@/components/ui/some-uiux/page-curl/page-curl";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const numbered = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <div key={i} className={i === 0 ? "grid h-full place-items-center bg-chart-4/30 text-2xl font-semibold" : "grid h-full place-items-center text-3xl font-semibold text-muted-foreground tabular-nums"}>
      {i === 0 ? "Sixteen" : i + 1}
    </div>
  ));

const SIXTEEN = numbered(16);
const PAIR = [
  <div key="a" className="grid h-full place-items-center bg-muted p-3 text-center text-sm font-medium">Two pages only</div>,
  <div key="b" className="grid h-full place-items-center p-3 text-center text-xs text-muted-foreground">Last page: the back cover</div>,
];

export default function PageCurlEdgeCases() {
  const [kind, setKind] = useState("narrow");
  const [view, setView] = useState(0);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[520px] justify-center py-6">
        {kind === "narrow" ? (
          <PageCurl key="narrow" label="Two page booklet" pages={PAIR} className="w-[288px]" />
        ) : kind === "many" ? (
          <PageCurl key="many" label="Sixteen page booklet" pages={SIXTEEN} ratio={0.8} intro={false} />
        ) : (
          <div className="flex w-full flex-col items-center gap-2">
            <PageCurl key="bare" label="Booklet without controls" pages={SIXTEEN} view={view} onViewChange={setView} nav={false} hint={null} intro={false} ratio={0.8} />
            <span className="text-xs text-muted-foreground tabular-nums">View {view} of {SIXTEEN.length / 2}</span>
          </div>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Edge case"
              size="sm"
              value={kind}
              onValueChange={(v) => {
                setKind(v);
                setView(0);
              }}
              options={[
                { value: "narrow", label: "288px, two pages" },
                { value: "many", label: "Sixteen pages" },
                { value: "bare", label: "No controls" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
