"use client";

import { useState } from "react";
import { NowPlaying } from "@/components/ui/some-uiux/now-playing/now-playing";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { TRACK_SHORT, useSim } from "./sim";

export const title = "Now Playing";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function NowPlayingExample() {
  const sim = useSim(85);
  const [page, setPage] = useState("light");
  const [open, setOpen] = useState(true);
  return (
    <>
      <div className={page === "dark" ? "dark bg-background text-foreground" : undefined}>
        <div className="flex min-h-[212px] items-start px-[95px] pt-8 pb-[33px] max-sm:px-4">
          <div className="w-[226px]"><NowPlaying track={TRACK_SHORT} {...sim} onMute={undefined} expanded={open} onExpandedChange={setOpen} /></div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Page">
            <SegmentedControl
              aria-label="Page"
              size="sm"
              value={page}
              onValueChange={setPage}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={open} icon={open ? <Check /> : undefined} className={open ? PRESSED : UNPRESSED} onClick={() => setOpen((o) => !o)}>
            Open
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
