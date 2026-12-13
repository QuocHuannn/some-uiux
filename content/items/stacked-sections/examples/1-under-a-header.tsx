"use client";

import { StackedSections } from "@/components/ui/some-uiux/stacked-sections/stacked-sections";
import { ExamplePanel } from "@/components/docs/example-kit";
import { PANES, TourPane } from "./panes";

export const title = "Under a sticky header";
export const flush = true;

export default function UnderAHeaderExample() {
  return (
    <>
      <div
        role="region"
        aria-label="Page with a sticky header, scroll to stack the steps"
        tabIndex={0}
        className="h-[600px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <header className="sticky top-0 z-20 flex h-14 items-center border-b border-border bg-background/90 px-6 text-[14px] font-semibold backdrop-blur">
          Product tour
        </header>
        <div className="mx-auto max-w-[760px] px-4 pt-8 pb-24 sm:px-6">
          {/* top = the header's height plus a little air, so pinned panes sit under the header, not behind it. */}
          <StackedSections offset={20} top={72} paneClassName="rounded-2xl">
            {PANES.map((p) => (
              <TourPane key={p.id} {...p} />
            ))}
          </StackedSections>
        </div>
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview</p>
      </ExamplePanel>
    </>
  );
}
