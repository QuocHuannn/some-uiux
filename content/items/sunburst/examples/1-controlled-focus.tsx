"use client";

import { useState } from "react";
import { Sunburst } from "@/components/ui/some-uiux/sunburst/sunburst";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { NOVEMBER, tickets } from "./demo-data";

export const title = "Controlled focus";

const AREAS = [{ value: "all", label: "All" }, ...(NOVEMBER.children ?? []).slice(0, 4).map((c) => ({ value: c.id, label: c.label }))];

export default function SunburstControlled() {
  const [focus, setFocus] = useState("all");
  const top = focus.split("/")[0]!;
  return (
    <div className="w-full max-w-[460px]">
      <Card>
        <CardHeader>
          <CardTitle>Ticket explorer</CardTitle>
          <CardDescription>The area picker and the chart share one focus. Now showing: {focus}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <SegmentedControl aria-label="Area" size="sm" value={AREAS.some((a) => a.value === top) ? top : "all"} onValueChange={setFocus} options={AREAS} className="w-full" />
          <Sunburst data={NOVEMBER} label="Support tickets, November 2026" formatValue={tickets} focus={focus} onFocusChange={setFocus} size={300} legend={false} partsLabel="parts" />
        </CardContent>
      </Card>
    </div>
  );
}
