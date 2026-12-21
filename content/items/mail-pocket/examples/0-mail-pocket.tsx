"use client";

import { useId, useState } from "react";
import { MailPocket } from "@/components/ui/some-uiux/mail-pocket/mail-pocket";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Mail Pocket";
export const flush = true;

const COLOURS = [
  { value: "var(--chart-1)", label: "Accent" },
  { value: "var(--chart-3)", label: "Chart 3" },
  { value: "var(--primary)", label: "Primary" },
];

/** A postcard drawn in theme tokens: a ridge, a lake and a low sun. Copy is our own. */
function Postcard() {
  const id = useId();
  return (
    <span className="relative block size-full bg-[color-mix(in_oklab,var(--chart-1)_14%,var(--card))]">
      <svg aria-hidden="true" viewBox="0 0 200 128" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={`${id}-lake`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--chart-1)" stopOpacity="0.45" />
            <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <circle cx="148" cy="46" r="15" fill="var(--chart-4)" opacity="0.85" />
        <path d="M0 78 38 44l22 18 30-30 38 36 22-14 50 28v46H0Z" fill="var(--chart-3)" opacity="0.55" />
        <path d="M0 92 46 66l34 18 40-22 80 34v32H0Z" fill="var(--chart-3)" opacity="0.8" />
        <rect y="100" width="200" height="28" fill={`url(#${id}-lake)`} />
        <path d="M120 108h40M134 116h22" stroke="var(--card)" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </svg>
      <span aria-hidden="true" className="absolute left-2 top-2 rounded-[4px] bg-card/90 px-1.5 py-0.5 text-[11px] font-medium leading-4 text-foreground">Ridge hut, day 3</span>
      <span className="sr-only">A drawing of a ridge above a lake at sunset, captioned Ridge hut, day 3.</span>
    </span>
  );
}

/** A hiker's postcard home. Names and places are invented. */
export default function MailPocketExample() {
  const [colour, setColour] = useState(COLOURS[0]!.value);
  const [open, setOpen] = useState(false);
  const statusId = useId();

  return (
    <div className="mx-auto grid w-full max-w-[420px] justify-items-center gap-6 px-4 py-10">
      <MailPocket label="Postcard from Ines" color={colour} open={open} onOpenChange={setOpen} aria-describedby={statusId}>
        <Postcard />
      </MailPocket>
      <p id={statusId} className="text-center text-[13px] text-muted-foreground">
        {open ? "Press again to tuck it back in." : "One card inside. Press the envelope to pull it out."}
      </p>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Envelope">
            <SegmentedControl aria-label="Envelope colour" size="sm" options={COLOURS} value={colour} onValueChange={setColour} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
