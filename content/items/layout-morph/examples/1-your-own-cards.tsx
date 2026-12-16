"use client";

import { useState } from "react";
import { LayoutMorph, type MorphItem, type MorphView } from "@/components/ui/some-uiux/layout-morph/layout-morph";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own cards and views";

const ITEMS: MorphItem[] = [
  { id: "a1", title: "Seed starter kit", place: "Plot 4, north bed", kind: "Kit", seconds: 600, year: 2026, tone: 2 },
  { id: "a2", title: "Rain barrel tap", place: "Shed wall", kind: "Water", seconds: 300, year: 2025, tone: 1 },
  { id: "a3", title: "Compost thermometer", place: "Bay two", kind: "Tool", seconds: 120, year: 2026, tone: 3 },
  { id: "a4", title: "Bean poles, set of six", place: "Plot 7", kind: "Kit", seconds: 900, year: 2024, tone: 2 },
  { id: "a5", title: "Frost cloth", place: "Greenhouse", kind: "Cover", seconds: 240, year: 2025, tone: 0 },
  { id: "a6", title: "Hand trowel", place: "Tool rack", kind: "Tool", seconds: 60, year: 2023, tone: 3 },
  { id: "a7", title: "Netting for brassicas", place: "Plot 2", kind: "Cover", seconds: 420, year: 2026, tone: 0 },
  { id: "a8", title: "Drip line, 20 m", place: "Plot 9", kind: "Water", seconds: 780, year: 2025, tone: 1 },
];

function Art({ item }: { item: MorphItem }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-muted">
      <span className="text-[40px] font-semibold tracking-tight text-muted-foreground/70">{item.title.slice(0, 1)}</span>
    </div>
  );
}

export default function LayoutMorphOwnCards() {
  const [view, setView] = useState<MorphView>("deck");
  const [last, setLast] = useState("none yet");
  return (
    <>
      <LayoutMorph
        title="Allotment shed"
        description="Eight things to borrow from the shed, in three views. Open one to see how long you may keep it."
        items={ITEMS}
        views={["deck", "grid", "fan"]}
        defaultView="deck"
        renderArt={(item) => <Art item={item} />}
        fieldLabels={{ place: "Kept at", length: "Loan", year: "Bought" }}
        stats={[
          { label: "Things", value: "8" },
          { label: "On loan", value: "3" },
        ]}
        onViewChange={setView}
        onFavouriteChange={(id, on) => setLast(`${id} ${on ? "added" : "removed"}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onViewChange">
            <span className="text-[13px] text-muted-foreground">{view}</span>
          </PanelRow>
          <PanelRow label="onFavouriteChange">
            <span className="text-[13px] text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
