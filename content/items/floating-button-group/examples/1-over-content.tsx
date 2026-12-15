"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FloatingButtonGroup } from "@/components/ui/some-uiux/floating-button-group/floating-button-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Over content";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Sparkle = () => (
  <svg {...S}>
    <path d="M8 2.5 9.2 6.8 13.5 8 9.2 9.2 8 13.5 6.8 9.2 2.5 8l4.3-1.2z" />
  </svg>
);
const Shorten = () => (
  <svg {...S}>
    <path d="M3 4.5h10M3 8h7M3 11.5h4" />
  </svg>
);
const Translate = () => (
  <svg {...S}>
    <path d="M2.5 4h6M5.5 2.5V4M4 4c.5 2.5 2 4 4 5M7.5 4c-.5 2.5-2.5 4.5-5 5.5M9 13.5l2.5-6 2.5 6M9.8 11.5h3.4" />
  </svg>
);
const Quote = () => (
  <svg {...S}>
    <path d="M3 4h4v4c0 2-1 3.5-3 4M9.5 4h4v4c0 2-1 3.5-3 4" />
  </svg>
);

const DIRS = [
  { value: "ltr", label: "LTR" },
  { value: "rtl", label: "RTL" },
];

export default function OverContentExample() {
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const [done, setDone] = useState("");
  return (
    <>
      <div dir={dir} className="mx-auto w-full max-w-lg p-4 sm:p-6">
        <div className="relative rounded-[14px] bg-card p-4 pt-16 shadow-[0_0_0_1px_var(--border)]">
          <FloatingButtonGroup
            label="Selected text"
            variant="floating"
            size="sm"
            className="absolute inset-x-0 top-3 mx-auto w-max"
            onAction={(id) => setDone(id)}
            items={[
              { id: "improve", label: "Improve", icon: <Sparkle /> },
              { id: "shorten", label: "Shorten", icon: <Shorten /> },
              { id: "translate", label: "Translate", icon: <Translate /> },
              { type: "separator" },
              { id: "quote", label: "Quote in reply", icon: <Quote />, iconOnly: true, shortcut: "Q" },
            ]}
          />
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            The agent drafted a reply to the customer. <mark className="rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,transparent)] px-0.5 text-foreground">Select a sentence to rewrite it in place</mark>, then send the whole message when it reads right.
          </p>
          <p className="mt-3 min-h-5 text-[12.5px] text-muted-foreground" aria-live="polite">
            {done ? `Ran “${done}” on the selection.` : "Arrow keys move along the toolbar; in a right-to-left page they follow the reading direction."}
          </p>
        </div>
        {/* Many labelled actions: on a narrow screen the row scrolls inside its tray, never the page. */}
        <FloatingButtonGroup
          label="Ticket actions"
          className="mt-4"
          onAction={(id) => setDone(id)}
          items={["Reply", "Assign", "Label", "Snooze", "Merge", "Escalate", "Export", "Close"].map((l) => ({ id: l.toLowerCase(), label: l }))}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Direction">
            <SegmentedControl aria-label="Direction" size="sm" value={dir} onValueChange={(v) => setDir(v as "ltr" | "rtl")} options={DIRS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
