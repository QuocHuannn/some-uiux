"use client";

import { useState } from "react";
import { ChordDiagram, type ChordGroup } from "@/components/ui/some-uiux/chord-diagram/chord-diagram";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Controlled isolation";

const REGIONS: ChordGroup[] = [
  { id: "west", label: "West" },
  { id: "central", label: "Central" },
  { id: "east", label: "East" },
  { id: "south", label: "South" },
];
/** Workspaces that moved their data residency from the row region to the column region. */
const MOVES = [
  [0, 64, 22, 31],
  [18, 0, 47, 12],
  [9, 38, 0, 56],
  [27, 7, 19, 0],
];

export default function ChordControlled() {
  const [active, setActive] = useState<string | null>("central");
  return (
    <div className="w-full max-w-[440px]">
      <Card>
        <CardHeader>
          <CardTitle>Residency moves</CardTitle>
          <CardDescription>Workspaces that moved region this quarter. The picker and the ring share one pinned group.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <SegmentedControl
            aria-label="Pinned region"
            size="sm"
            value={active ?? "none"}
            onValueChange={(v) => setActive(v === "none" ? null : v)}
            options={[{ value: "none", label: "None" }, ...REGIONS.map((r) => ({ value: r.id, label: r.label }))]}
            className="w-full"
          />
          <ChordDiagram groups={REGIONS} matrix={MOVES} label="Workspaces moved between regions" active={active} onActiveChange={setActive} legend={false} size={320} />
        </CardContent>
      </Card>
    </div>
  );
}
