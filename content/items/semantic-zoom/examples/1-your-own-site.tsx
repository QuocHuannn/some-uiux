"use client";

import { useState } from "react";
import { SemanticZoom, type ZoomSite } from "@/components/ui/some-uiux/semantic-zoom/semantic-zoom";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own site";

const shelf = (prefix: string, items: string[], qtys: number[]) =>
  items.map((item, i) => ({ id: `${prefix}${i}`, code: `${prefix.toUpperCase()}-${i + 1}`, item, qty: qtys[i], capacity: 20, reorder: 4, picks: (i * 3) % 7 }));

const LIBRARY: ZoomSite = {
  name: "Tool library",
  zones: [
    {
      id: "wood",
      name: "Woodwork",
      note: "Saws, clamps, sanders",
      aisles: [
        { id: "wood-a", name: "Wall A", bins: shelf("wa", ["Jigsaw", "Orbital sander", "Bar clamps", "Chisel set", "Mitre box"], [6, 2, 14, 9, 0]) },
        { id: "wood-b", name: "Wall B", bins: shelf("wb", ["Router", "Planer", "Dowel jig", "Glue gun"], [3, 1, 7, 12]) },
      ],
    },
    {
      id: "garden",
      name: "Garden",
      note: "Seasonal, outside shed",
      aisles: [{ id: "garden-a", name: "Shed rack", bins: shelf("ga", ["Hedge trimmer", "Leaf blower", "Edger", "Pruning saw", "Wheelbarrow", "Tiller"], [2, 5, 1, 8, 3, 0]) }],
    },
  ],
};

export default function SemanticZoomOwnSite() {
  const [loc, setLoc] = useState("site");
  return (
    <>
      <SemanticZoom title="Borrow a tool" site={LIBRARY} onLocationChange={setLoc} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onLocationChange">
            <span className="text-[13px] text-muted-foreground">{loc}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
