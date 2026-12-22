"use client";

import { useState } from "react";
import { HoverImageList } from "@/components/ui/some-uiux/hover-image-list/hover-image-list";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Hover Image List";

const S = "/demo/marketing/template-studio-landing";
const WORK = [
  { id: "boat", title: "Paper boat, open water", note: "Title sequence for a sailing documentary", meta: "2026", image: `${S}/boat.webp`, href: "#paper-boat", focus: "62% 60%" },
  { id: "greenhouse", title: "Night greenhouse", note: "Set for a seed company’s winter film", meta: "2026", image: `${S}/greenhouse.webp`, href: "#night-greenhouse" },
  { id: "fox", title: "Eleven foxes for a tea shop", note: "Glazed ceramics, shop window", meta: "2025", image: `${S}/fox.webp`, href: "#eleven-foxes", focus: "50% 30%" },
  { id: "prism", title: "How a prism works", note: "Permanent exhibit, physics museum", meta: "2025", image: `${S}/prism.webp`, href: "#prism" },
  { id: "ridges", title: "Ridges", note: "Folded paper landscapes, series of nine", meta: "2024", image: `${S}/ridges.webp`, href: "#ridges" },
];

export default function HoverImageListExample() {
  const [picture, setPicture] = useState("pointer");
  return (
    <div className="mx-auto w-full max-w-[820px] py-6">
      <HoverImageList label="Selected work" items={WORK} picture={picture as "pointer" | "aside"} onSelect={(_, e) => e.preventDefault()} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Picture">
            <SegmentedControl aria-label="Picture" size="sm" value={picture} onValueChange={setPicture} options={[{ value: "pointer", label: "With the pointer" }, { value: "aside", label: "At the end" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
