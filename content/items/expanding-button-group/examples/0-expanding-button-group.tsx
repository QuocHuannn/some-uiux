"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExpandingButtonGroup, type ExpandingButtonGroupSize } from "@/components/ui/some-uiux/expanding-button-group/expanding-button-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Expanding Button Group";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Reply = () => (
  <svg {...S}>
    <path d="M6.5 4 3 7.5 6.5 11M3 7.5h6a4 4 0 0 1 4 4v1" />
  </svg>
);
const Forward = () => (
  <svg {...S}>
    <path d="M9.5 4 13 7.5 9.5 11M13 7.5H7a4 4 0 0 0-4 4v1" />
  </svg>
);
const Archive = () => (
  <svg {...S}>
    <rect x="2" y="3" width="12" height="3" rx="1" />
    <path d="M3 6v6.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6M6.5 9h3" />
  </svg>
);
const Clock = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3l2 1.5" />
  </svg>
);
const Trash = () => (
  <svg {...S}>
    <path d="M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4.25 4.25l.6 8.5a1 1 0 0 0 1 .93h4.3a1 1 0 0 0 1-.93l.6-8.5" />
  </svg>
);
const Download = () => (
  <svg {...S}>
    <path d="M8 2.5v8M4.75 7.5 8 10.75l3.25-3.25M3 13.5h10" />
  </svg>
);
const Link = () => (
  <svg {...S}>
    <path d="M6.75 9.25a2.75 2.75 0 0 0 3.9 0l2-2a2.76 2.76 0 0 0-3.9-3.9l-.6.6M9.25 6.75a2.75 2.75 0 0 0-3.9 0l-2 2a2.76 2.76 0 0 0 3.9 3.9l.6-.6" />
  </svg>
);
const Pencil = () => (
  <svg {...S}>
    <path d="M10.6 2.9a1.5 1.5 0 0 1 2.1 0l.4.4a1.5 1.5 0 0 1 0 2.1L6.3 12.2 3 13l.8-3.3z" />
  </svg>
);
const Globe = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M2.25 8h11.5M8 2.25c1.6 1.6 2.4 3.5 2.4 5.75S9.6 12.15 8 13.75C6.4 12.15 5.6 10.25 5.6 8S6.4 3.85 8 2.25z" />
  </svg>
);
const Duplicate = () => (
  <svg {...S}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
    <path d="M3.5 10.5a1.5 1.5 0 0 1-1-1.42V4A1.5 1.5 0 0 1 4 2.5h5.08a1.5 1.5 0 0 1 1.42 1" />
  </svg>
);
const Pin = () => (
  <svg {...S}>
    <path d="M6 2.5h4M7 2.5v4L4.5 9h7L9 6.5v-4M8 9v4.5" />
  </svg>
);

const SIZES = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
];

export default function ExpandingButtonGroupExample() {
  const [size, setSize] = useState<ExpandingButtonGroupSize>("md");
  const [last, setLast] = useState("");
  return (
    <>
      <div className="mx-auto grid w-full max-w-md justify-items-start gap-4 p-4 sm:p-6">
        <ExpandingButtonGroup
          label="Message actions"
          size={size}
          onAction={setLast}
          items={[
            { id: "reply", label: "Reply", icon: <Reply /> },
            { id: "forward", label: "Forward", icon: <Forward /> },
            { id: "archive", label: "Archive", icon: <Archive />, doneLabel: "Archived" },
            { id: "snooze", label: "Snooze", icon: <Clock />, doneLabel: "Snoozed" },
            { id: "delete", label: "Delete", icon: <Trash />, tone: "danger" },
          ]}
        />
        <ExpandingButtonGroup
          label="File actions"
          size="sm"
          onAction={setLast}
          items={[
            { id: "download", label: "Download", icon: <Download />, doneLabel: "Saved" },
            { id: "copy-link", label: "Copy link", icon: <Link />, doneLabel: "Copied" },
            { id: "edit", label: "Edit", icon: <Pencil /> },
          ]}
        />
        <ExpandingButtonGroup
          label="Page actions"
          size={size}
          onAction={setLast}
          items={[
            { id: "publish", label: "Publish", icon: <Globe />, doneLabel: "Published" },
            { id: "duplicate", label: "Duplicate", icon: <Duplicate />, doneLabel: "Duplicated" },
            { id: "pin", label: "Pin", icon: <Pin />, doneLabel: "Pinned" },
            { id: "remove", label: "Delete", icon: <Trash />, tone: "danger" },
          ]}
        />
        <p className="min-h-5 text-[12.5px] text-muted-foreground" aria-live="polite">
          {last ? `Ran “${last}”.` : "Point at an icon, or Tab in and use the arrow keys."}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as ExpandingButtonGroupSize)} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
