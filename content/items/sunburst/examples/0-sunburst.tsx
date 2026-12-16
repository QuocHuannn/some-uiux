"use client";

import { useState } from "react";
import { Sunburst } from "@/components/ui/some-uiux/sunburst/sunburst";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { NOVEMBER, OCTOBER, tickets } from "./demo-data";

export const title = "Sunburst";

export default function SunburstExample() {
  const [month, setMonth] = useState("nov");
  const [depth, setDepth] = useState("3");
  return (
    <>
      <div className="w-full max-w-[680px]">
        <Card>
          <CardHeader>
            <CardTitle>Support tickets</CardTitle>
            <CardDescription>{month === "nov" ? "November 2026" : "October 2026"}, by product area, topic and detail</CardDescription>
          </CardHeader>
          <CardContent>
            <Sunburst data={month === "nov" ? NOVEMBER : OCTOBER} label={`Support tickets, ${month === "nov" ? "November" : "October"} 2026`} formatValue={tickets} depth={Number(depth)} />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Month">
            <SegmentedControl aria-label="Month" size="sm" value={month} onValueChange={setMonth} options={[{ value: "oct", label: "October" }, { value: "nov", label: "November" }]} />
          </PanelRow>
          <PanelRow label="Rings">
            <SegmentedControl aria-label="Rings" size="sm" value={depth} onValueChange={setDepth} options={[{ value: "2", label: "2" }, { value: "3", label: "3" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
