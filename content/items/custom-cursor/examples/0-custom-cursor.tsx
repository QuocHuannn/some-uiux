"use client";

import { useState } from "react";
import { CustomCursor } from "@/components/ui/some-uiux/custom-cursor";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Custom Cursor";

type Variant = "arrow" | "dot" | "crosshair";

const posts = [
  { title: "Faster search in large repos", meta: "Changelog · 4 min read" },
  { title: "Tasks now keep their history", meta: "Guide · 6 min read" },
  { title: "Writing docs agents can use", meta: "Essay · 9 min read" },
];

export default function CustomCursorExample() {
  const [variant, setVariant] = useState<Variant>("arrow");
  return (
    <>
      <CustomCursor variant={variant} className="rounded-xl">
        <div className="grid gap-4 p-6 pt-[25px]">
          <input type="search" placeholder="Search posts" className="h-9 w-full max-w-[288px] rounded-[10px] border bg-card px-3 text-[13.5px] outline-none placeholder:text-muted-foreground focus-visible:border-ring" />
          <div className="grid gap-3 sm:grid-cols-3">
            {posts.map((p) => (
              <a key={p.title} href="#" onClick={(e) => e.preventDefault()} data-cursor-label="Read" className="grid min-h-[118px] content-between gap-4 rounded-xl border bg-card p-4">
                <span className="text-[15px] font-medium leading-snug">{p.title}</span>
                <span className="text-[12.5px] text-muted-foreground">{p.meta}</span>
              </a>
            ))}
          </div>
        </div>
      </CustomCursor>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as Variant)}
              options={[
                { value: "arrow", label: "Arrow" },
                { value: "dot", label: "Dot" },
                { value: "crosshair", label: "Crosshair" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
