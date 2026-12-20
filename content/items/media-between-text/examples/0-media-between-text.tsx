"use client";

import { useState } from "react";
import { MediaBetweenText } from "@/components/ui/some-uiux/media-between-text/media-between-text";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Media Between Text";
export const flush = true;

type Trigger = "hover" | "view" | "manual";

export default function MediaBetweenTextExample() {
  const [trigger, setTrigger] = useState<Trigger>("hover");
  const [media, setMedia] = useState<"image" | "video">("image");
  const [open, setOpen] = useState(false);
  // A new trigger starts closed, and "view" remounts so it can open again.
  const key = `${trigger}-${media}`;

  return (
    <>
      <div className="flex min-h-[16rem] flex-col items-center justify-center gap-3 px-6 py-14 text-center">
        <p className="text-[12.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">The letter-writing club</p>
        <a href="#club" className={cn(focusRing, "rounded-md text-foreground no-underline focus-visible:outline-offset-4")}>
          <MediaBetweenText
            key={key}
            as="span"
            before="Slow letters,"
            after="written by hand"
            src={media === "image" ? "/demo/stationery/fountain-pen.webp" : "/demo/illustrations/lanterns.mp4"}
            trigger={trigger}
            open={open}
            mediaClassName="w-[1.9em]"
            className="block text-balance text-[30px] leading-[1.15] font-semibold tracking-[-0.02em] sm:text-[44px]"
          />
        </a>
        <p className="max-w-[40ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Meets the first Sunday of the month. Paper and ink are on us.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Trigger">
            <SegmentedControl
              aria-label="Trigger"
              size="sm"
              value={trigger}
              onValueChange={(v) => {
                setTrigger(v as Trigger);
                setOpen(false);
              }}
              options={[
                { value: "hover", label: "Hover" },
                { value: "view", label: "In view" },
                { value: "manual", label: "Button" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Media">
            <SegmentedControl
              aria-label="Media"
              size="sm"
              value={media}
              onValueChange={(v) => setMedia(v as "image" | "video")}
              options={[
                { value: "image", label: "Image" },
                { value: "video", label: "Video" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          {/* The label says what a press does; no aria-pressed on top, which would read "Close, pressed". */}
          <Button variant="secondary" size="sm" disabled={trigger !== "manual"} onClick={() => setOpen((o) => !o)}>
            {open ? "Close" : "Open"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
