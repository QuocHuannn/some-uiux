"use client";

import { useState } from "react";
import { ChordDiagram } from "@/components/ui/some-uiux/chord-diagram/chord-diagram";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { AFTER, BEFORE, CATEGORIES, SERVICES } from "./demo-data";

export const title = "Chord Diagram";

const k = (v: number) => `${v}k`;

export default function ChordDiagramExample() {
  const [stage, setStage] = useState("after");
  const when = stage === "after" ? "with the retrieval cache" : "before the retrieval cache";
  return (
    <>
      <div className="w-full max-w-[560px]">
        <Card>
          <CardHeader>
            <CardTitle>Service calls</CardTitle>
            <CardDescription>Calls per hour between services, {when}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChordDiagram groups={SERVICES} matrix={stage === "after" ? AFTER : BEFORE} categories={CATEGORIES} formatValue={k} label={`Calls per hour between services, ${when}`} />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stage">
            <SegmentedControl aria-label="Stage" size="sm" value={stage} onValueChange={setStage} options={[{ value: "before", label: "Before cache" }, { value: "after", label: "With cache" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
