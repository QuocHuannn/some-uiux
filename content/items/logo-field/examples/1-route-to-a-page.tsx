"use client";

import { useState } from "react";
import { LogoField, SAMPLE_BRANDS, type LogoFieldBrand } from "@/components/ui/some-uiux/logo-field/logo-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Route to a page";
export const flush = true;

// A smaller wall: eight marks, six with stories, drawn in the text colour so they match light and dark.
const MONO: LogoFieldBrand[] = SAMPLE_BRANDS.slice(4, 12).map((b) => ({
  ...b,
  color: undefined,
}));

export default function LogoFieldRouteExample() {
  const [mode, setMode] = useState<"panel" | "page">("page");
  const [last, setLast] = useState<string | null>(null);
  return (
    <>
      <LogoField
        brands={MONO}
        count={860}
        title="Picked by {count} small factories"
        description="Mono marks, and stories that open their own page."
        onOpenStory={(brand) => {
          setLast(brand.name);
          return mode === "panel";
        }}
      />
      <p role="status" className="min-h-8 px-4 pb-6 text-center text-xs text-muted-foreground">
        {last && mode === "page" ? `Would open /customers/${last.toLowerCase().replace(/[^a-z]+/g, "-")}` : ""}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open a story in">
            <SegmentedControl
              aria-label="Open a story in"
              size="sm"
              value={mode}
              onValueChange={(v) => {
                setMode(v as "panel" | "page");
                setLast(null);
              }}
              options={[
                { value: "page", label: "Your page" },
                { value: "panel", label: "The panel" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
