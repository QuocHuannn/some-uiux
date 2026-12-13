"use client";

import { useState } from "react";
import { AnnouncementPill, type AnnouncementCard } from "@/components/ui/some-uiux/blocks/site/announcement-pill";
import { HeroCentered } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Announcement Pill";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const DESCRIPTION = "Open any finished run and step through it: every tool call, token count and handoff, in order, with the state at each step.";

const CARDS: Record<"list" | "image", AnnouncementCard> = {
  list: {
    title: "Run replays",
    date: "2026-11-18",
    description: DESCRIPTION,
    items: ["Scrub by step or by time", "Jump straight to the failing tool call", "Share a link that opens at that step"],
    link: { label: "Read the changelog", href: "#changelog" },
  },
  image: {
    title: "Run replays",
    date: "2026-11-18",
    description: DESCRIPTION,
    media: { alt: "A run replay with a timeline of steps", hue: 212 },
    link: { label: "Read the changelog", href: "#changelog" },
  },
};

export default function AnnouncementPillExample() {
  const [card, setCard] = useState<"list" | "image">("list");
  const [align, setAlign] = useState<"center" | "start">("center");
  const [preview, setPreview] = useState(true);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="min-h-[520px] px-4 py-6">
        <HeroCentered
          align={align === "start" ? "start" : "center"}
          spacing="snug"
          eyebrow={<AnnouncementPill text="Run replays are here" card={CARDS[card]} align={align} preview={preview} open={open} onOpenChange={setOpen} />}
          title="Every agent run, on the record"
          lead="Trace, replay and share what your agents did, step by step."
          primary={{ label: "Start free", href: "#start" }}
          secondary={{ label: "Read the docs", href: "#docs" }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Card">
            <SegmentedControl
              aria-label="Card"
              size="sm"
              value={card}
              onValueChange={(v) => setCard(v as "list" | "image")}
              options={[
                { value: "list", label: "List" },
                { value: "image", label: "Image" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Grows from">
            <SegmentedControl
              aria-label="Grows from"
              size="sm"
              value={align}
              onValueChange={(v) => setAlign(v as "center" | "start")}
              options={[
                { value: "center", label: "Centre" },
                { value: "start", label: "Start" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={preview} icon={preview ? <Check /> : undefined} className={preview ? PRESSED : UNPRESSED} onClick={() => setPreview((v) => !v)}>
            Hover preview
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={open} icon={open ? <Check /> : undefined} className={open ? PRESSED : UNPRESSED} onClick={() => setOpen((v) => !v)}>
            Open
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
