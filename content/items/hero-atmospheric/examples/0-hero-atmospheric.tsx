"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { HeroAtmospheric, HeroAtmosphericAction } from "@/components/ui/some-uiux/hero-atmospheric/hero-atmospheric";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { DUSK, MEADOW, VALLEY } from "../scenes";

export const title = "Hero Atmospheric";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const SCENES = { meadow: MEADOW, valley: VALLEY, dusk: DUSK };

export default function Example() {
  const [scene, setScene] = useState<keyof typeof SCENES>("meadow");
  const [frame, setFrame] = useState<"card" | "bleed">("card");
  const [font, setFont] = useState<"editorial" | "sans">("editorial");
  const [veil, setVeil] = useState(true);
  return (
    <>
      <div className={frame === "card" ? "mx-auto w-full max-w-[680px]" : "-mx-4 sm:-mx-8"}>
        <HeroAtmospheric
          image={SCENES[scene]}
          tone="light"
          frame={frame}
          font={font}
          skyVeil={veil}
          as="h2"
          brand={
            <>
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="8" cy="8" r="6.25" />
                <path d="M3.5 8.5h9" />
              </svg>
              Solvay
            </>
          }
          nav={[
            { label: "Cabins", href: "#cabins" },
            { label: "Journal", href: "#journal" },
            { label: "Seasons", href: "#seasons" },
          ]}
          navAction={
            <HeroAtmosphericAction href="#book" variant="chip">
              Book a stay
            </HeroAtmosphericAction>
          }
          eyebrow="Autumn residency · Open now"
          title="A slower place to think and build"
          subtitle="Quiet timber cabins at the edge of the valley, made for deep writing, unhurried research and small team offsites."
          actions={
            <>
              <HeroAtmosphericAction href="#reserve">Reserve a week</HeroAtmosphericAction>
              <HeroAtmosphericAction href="#guide" variant="quiet">
                Read the field guide
              </HeroAtmosphericAction>
            </>
          }
          footer="Val Brenna, Alpine valley · 1,140 m elevation"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scene">
            <SegmentedControl
              aria-label="Scene"
              size="sm"
              value={scene}
              onValueChange={(v) => setScene(v as keyof typeof SCENES)}
              options={[
                { value: "meadow", label: "Meadow" },
                { value: "valley", label: "Valley" },
                { value: "dusk", label: "Dusk" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Frame">
            <SegmentedControl aria-label="Frame" size="sm" value={frame} onValueChange={(v) => setFrame(v as "card" | "bleed")} options={[{ value: "card", label: "Card" }, { value: "bleed", label: "Full bleed" }]} />
          </PanelRow>
          <PanelRow label="Typography">
            <SegmentedControl aria-label="Typography" size="sm" value={font} onValueChange={(v) => setFont(v as "editorial" | "sans")} options={[{ value: "editorial", label: "Editorial" }, { value: "sans", label: "Sans" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={veil ? <Check /> : undefined} className={veil ? PRESSED : UNPRESSED} aria-pressed={veil} onClick={() => setVeil(!veil)}>
            Sky veil
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
