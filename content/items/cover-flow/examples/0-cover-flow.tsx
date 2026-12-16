"use client";

import { useState } from "react";
import { CoverFlow, type CoverFlowItem } from "@/components/ui/some-uiux/cover-flow/cover-flow";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cover Flow";
export const flush = true;

const DIR = "/demo/marketing/template-studio-landing";

const PRINTS: CoverFlowItem[] = [
  { id: "salt-dune", title: "Salt Dune", subtitle: "Tabletop study, plaster and sand", meta: "A3", image: `${DIR}/desert.webp`, alt: "A small sculpted dune lit warm from one side on a grey table" },
  { id: "quarry-vein", title: "Quarry Vein", subtitle: "Macro, polished stone", meta: "A2", image: `${DIR}/marble.webp`, alt: "Close-up of white marble with dark veins and a thread of gold" },
  { id: "folded-light", title: "Folded Light", subtitle: "Paper relief, backlit", meta: "A2", image: `${DIR}/ridges.webp`, alt: "Pink and violet paper folded into soft ridges" },
  { id: "keeper", title: "Keeper", subtitle: "Glass sphere on white", meta: "A4", image: `${DIR}/globe.webp`, imagePosition: "center 60%", alt: "A tiny lighthouse inside a glass sphere casting a long shadow" },
  { id: "first-voyage", title: "First Voyage", subtitle: "Night water, one flash", meta: "A3", image: `${DIR}/boat.webp`, alt: "A white paper boat floating on dark blue water" },
  { id: "warm-house", title: "Warm House", subtitle: "Long exposure in fog", meta: "A2", image: `${DIR}/greenhouse.webp`, alt: "A glowing glasshouse on a hill at dusk with mist rising" },
  { id: "shelf-fox", title: "Shelf Fox", subtitle: "Glazed ceramic, window light", meta: "A4", image: `${DIR}/fox.webp`, imagePosition: "40% center", alt: "A glossy ceramic fox sitting on a teal shelf" },
  { id: "split-beam", title: "Split Beam", subtitle: "Prism on a white sweep", meta: "A3", image: `${DIR}/prism-800.webp`, alt: "A glass prism splitting a beam into a rainbow across a white floor" },
];

export default function CoverFlowExample() {
  const [reflection, setReflection] = useState(true);
  const [front, setFront] = useState(2);
  return (
    <>
      <div className="px-0 py-8 sm:py-10">
        <CoverFlow items={PRINTS} label="Studio prints, winter edition" defaultIndex={2} reflection={reflection} onIndexChange={setFront} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reflection">
            <Switch checked={reflection} onCheckedChange={setReflection} label="Show reflections" />
          </PanelRow>
          <PanelRow label="In front">
            <span className="text-[13px] text-muted-foreground">{PRINTS[front]?.title}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
