"use client";

import { useState } from "react";
import { HeroCentered } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { DotSpotlight } from "@/components/ui/some-uiux/blocks/backgrounds/dot-spotlight";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Hero";
export const flush = true;

const FACES = ["maya-okafor", "theo-lindqvist", "aiko-tanaka", "leo-duarte"].map((n) => `/demo/marketing/avatars/${n}.svg`);

export default function HeroExample() {
  const [bg, setBg] = useState<"none" | "dots">("none");
  return (
    <>
      <HeroCentered
        as="h2"
        title="Expense reports that file themselves"
        lead="Northwind matches every card transaction to its receipt, flags what breaks policy and exports to your ledger each night."
        primary={{ label: "Start a 14-day trial", href: "#/sign-up" }}
        secondary={{ label: "See how matching works", href: "#/how-it-works" }}
        proof={{ value: "2,140", label: "finance teams close the month with Northwind", avatars: FACES }}
        background={bg === "dots" ? <DotSpotlight /> : undefined}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Background">
            <SegmentedControl
              aria-label="Background"
              size="sm"
              value={bg}
              onValueChange={(v) => setBg(v as "none" | "dots")}
              options={[
                { value: "none", label: "Plain" },
                { value: "dots", label: "Dot Spotlight" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
