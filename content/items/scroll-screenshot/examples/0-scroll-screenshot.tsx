"use client";

import { useState } from "react";
import { ScrollScreenshot, type ScrollScreenshotVariant } from "@/components/ui/some-uiux/scroll-screenshot/scroll-screenshot";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ChangelogPage, PantryPage, StudioPage } from "./demo-data";

export const title = "Scroll screenshot";
export const flush = true;

const WORK = [
  { name: "Little Pantry", kind: "Meal-kit shop", alt: "Little Pantry home page: a warm hero, a weekly menu, three steps, reviews and a footer", Page: PantryPage },
  { name: "north/field", kind: "Studio portfolio", alt: "north/field portfolio: a large headline over five project tiles and a contact block", Page: StudioPage },
  { name: "Ledgerline", kind: "Product changelog", alt: "Ledgerline changelog: seven dated release notes, newest first", Page: ChangelogPage },
];

export default function ScrollScreenshotExample() {
  const [variant, setVariant] = useState<ScrollScreenshotVariant>("glide");
  const [speed, setSpeed] = useState("6000");
  return (
    <>
      <div className="px-4 py-10 sm:px-8 sm:py-12">
        <ul className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-3">
          {WORK.map(({ name, kind, alt, Page }) => (
            <li key={name} className="grid gap-2.5">
              <ScrollScreenshot alt={alt} variant={variant} duration={Number(speed)} className="aspect-[3/4]">
                <Page />
              </ScrollScreenshot>
              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <span className="text-[13.5px] font-medium">{name}</span>
                <span className="text-[12px] text-muted-foreground">{kind}</span>
              </div>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-5 max-w-4xl text-[12.5px] text-muted-foreground">Hover a page or Tab to it to see it all. Enter pauses, Escape goes back up; on a phone, tap.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as ScrollScreenshotVariant)}
              options={[
                { value: "glide", label: "Glide" },
                { value: "bounce", label: "Bounce" },
                { value: "zoom", label: "Zoom" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Duration">
            <SegmentedControl
              aria-label="Duration"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "3000", label: "3 s" },
                { value: "6000", label: "6 s" },
                { value: "10000", label: "10 s" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
