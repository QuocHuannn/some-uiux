"use client";

import { useState } from "react";
import { CohortRetention } from "@/components/ui/some-uiux/cohort-retention/cohort-retention";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ACCENTS, COHORTS, STARTS } from "./data";

export const title = "Cohort Retention";

export default function CohortRetentionExample() {
  const [display, setDisplay] = useState<"percent" | "count">("percent");
  const [data, setData] = useState("sample");
  const [picked, setPicked] = useState<string | null>(null);
  const [accent, setAccent] = useState<keyof typeof ACCENTS>("default");

  return (
    <>
      <div className="w-full max-w-[820px]" style={ACCENTS[accent].value ? ({ "--su-accent": ACCENTS[accent].value } as React.CSSProperties) : undefined}>
        <Card>
          <CardHeader>
            <CardTitle>Weekly retention</CardTitle>
            <CardDescription>Workspaces still running agents, by the week they signed up</CardDescription>
          </CardHeader>
          <CardContent>
            <CohortRetention
              label="Weekly retention by signup cohort"
              cohorts={data === "sample" ? COHORTS : []}
              display={display}
              unit="workspaces"
              onSelect={(c, w) => setPicked(`${c === -1 ? "the average" : `the ${STARTS[c]} cohort`}, week ${w}`)}
            />
            <p role="status" className="mt-3 min-h-[18px] text-[12.5px] text-muted-foreground">
              {picked ? `Showing workspaces from ${picked}.` : "Select a cell to list its workspaces."}
            </p>
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cells">
            <SegmentedControl aria-label="Cells" size="sm" value={display} onValueChange={(v) => setDisplay(v as typeof display)} options={[{ value: "percent", label: "Percent" }, { value: "count", label: "Workspaces" }]} />
          </PanelRow>
          <PanelRow label="Accent">
            <SegmentedControl aria-label="Accent" size="sm" value={accent} onValueChange={(v) => setAccent(v as keyof typeof ACCENTS)} options={Object.entries(ACCENTS).map(([value, a]) => ({ value, label: a.label }))} />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={(v) => {
                setData(v);
                setPicked(null);
              }}
              options={[{ value: "sample", label: "Sample" }, { value: "empty", label: "Empty" }]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
