"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ButtonGroup, type ButtonGroupSize } from "@/components/ui/some-uiux/button-group/button-group";
import type { DropdownItem } from "@/components/ui/some-uiux/dropdown";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Button Group";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Link = () => (
  <svg {...S}>
    <path d="M6.75 9.25a2.75 2.75 0 0 0 3.9 0l2-2a2.76 2.76 0 0 0-3.9-3.9l-.6.6M9.25 6.75a2.75 2.75 0 0 0-3.9 0l-2 2a2.76 2.76 0 0 0 3.9 3.9l.6-.6" />
  </svg>
);
const Check = () => (
  <svg {...S} strokeWidth={1.75}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Copy = () => (
  <svg {...S}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
    <path d="M3.5 10.5a1.5 1.5 0 0 1-1-1.42V4A1.5 1.5 0 0 1 4 2.5h5.08a1.5 1.5 0 0 1 1.42 1" />
  </svg>
);
const Archive = () => (
  <svg {...S}>
    <rect x="2" y="3" width="12" height="3" rx="1" />
    <path d="M3 6v6.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6M6.5 9h3" />
  </svg>
);
const Minus = () => (
  <svg {...S}>
    <path d="M3.5 8h9" />
  </svg>
);
const Plus = () => (
  <svg {...S}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Save = () => (
  <svg {...S}>
    <path d="M3 3.5A1 1 0 0 1 4 2.5h6.5L13 5v7.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
    <path d="M5.5 2.5v3h4M5 13.5V10h6v3.5" />
  </svg>
);
const Eye = () => (
  <svg {...S}>
    <path d="M1.75 8S4 3.5 8 3.5 14.25 8 14.25 8 12 12.5 8 12.5 1.75 8 1.75 8z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);

const MORE: DropdownItem[] = [
  { id: "rename", label: "Rename…" },
  { id: "move", label: "Move to folder…" },
  { id: "history", label: "Version history" },
  { id: "delete", label: "Delete", danger: true },
];

const SIZES = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
];

export default function ButtonGroupExample() {
  const [size, setSize] = useState<ButtonGroupSize>("md");
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [note, setNote] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const share = () => {
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <>
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 p-4 sm:p-6">
        <ButtonGroup
          label="Document actions"
          size={size}
          items={[
            { id: "share", label: copied ? "Copied" : "Share", reserve: ["Copied"], icon: copied ? <Check /> : <Link />, onSelect: share },
            { id: "duplicate", label: "Duplicate", icon: <Copy />, onSelect: () => setNote("Duplicated “Launch review”.") },
            { id: "archive", label: "Archive", icon: <Archive />, onSelect: () => setNote("Archived “Launch review”.") },
          ]}
          menu={{ label: "More actions", items: MORE, onSelect: (item) => setNote(`${String(item.label).replace("…", "")} chosen.`) }}
        />
        <ButtonGroup
          label="Zoom"
          size={size}
          items={[
            { id: "out", label: "Zoom out", icon: <Minus />, iconOnly: true, disabled: zoom <= 50, onSelect: () => setZoom((z) => Math.max(50, z - 25)) },
            { id: "level", label: `Zoom ${zoom}%, reset to 100%`, content: <span className="inline-block min-w-[4ch] text-center">{zoom}%</span>, onSelect: () => setZoom(100) },
            { id: "in", label: "Zoom in", icon: <Plus />, iconOnly: true, disabled: zoom >= 200, onSelect: () => setZoom((z) => Math.min(200, z + 25)) },
          ]}
        />
        <ButtonGroup
          label="Publish"
          variant="solid"
          size={size}
          items={[
            { id: "save", label: "Save", icon: <Save />, onSelect: () => setNote("Saved.") },
            { id: "preview", label: "Preview", icon: <Eye />, onSelect: () => setNote("Opened the preview.") },
          ]}
        />
        <p className="min-h-5 text-center text-[12.5px] text-muted-foreground" aria-live="polite">
          {note}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as ButtonGroupSize)} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
