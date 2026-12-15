"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FloatingButtonGroup, type FloatingButtonGroupSize } from "@/components/ui/some-uiux/floating-button-group/floating-button-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Floating Button Group";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Undo = () => (
  <svg {...S}>
    <path d="M5.5 3.5 2.75 6.25 5.5 9M3 6.25h6.25a3.75 3.75 0 0 1 0 7.5H7" />
  </svg>
);
const Redo = () => (
  <svg {...S}>
    <path d="M10.5 3.5 13.25 6.25 10.5 9M13 6.25H6.75a3.75 3.75 0 0 0 0 7.5H9" />
  </svg>
);
const Comment = () => (
  <svg {...S}>
    <path d="M3 3.5h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H8l-3 2.5v-2.5H3a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z" />
  </svg>
);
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
const Play = () => (
  <svg {...S}>
    <path d="M5 3.25v9.5L12.5 8z" />
  </svg>
);
const ZoomIn = () => (
  <svg {...S}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m13.5 13.5-3.3-3.3M5 7h4M7 5v4" />
  </svg>
);
const ZoomOut = () => (
  <svg {...S}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m13.5 13.5-3.3-3.3M5 7h4" />
  </svg>
);
const Fit = () => (
  <svg {...S}>
    <path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3" />
  </svg>
);
const Lock = () => (
  <svg {...S}>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);
const Eye = () => (
  <svg {...S}>
    <path d="M1.75 8S4 3.5 8 3.5 14.25 8 14.25 8 12 12.5 8 12.5 1.75 8 1.75 8z" />
    <circle cx="8" cy="8" r="2" />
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
const Archive = () => (
  <svg {...S}>
    <rect x="2" y="3" width="12" height="3" rx="1" />
    <path d="M3 6v6.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6M6.5 9h3" />
  </svg>
);
const Trash = () => (
  <svg {...S}>
    <path d="M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4.25 4.25l.6 8.5a1 1 0 0 0 1 .93h4.3a1 1 0 0 0 1-.93l.6-8.5" />
  </svg>
);

const SIZES = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
];

export default function FloatingButtonGroupExample() {
  const [size, setSize] = useState<FloatingButtonGroupSize>("md");
  const [presenting, setPresenting] = useState(false);
  const [locked, setLocked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [last, setLast] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const share = () => {
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <>
      <div className="mx-auto grid w-full max-w-lg justify-items-center gap-6 p-4 sm:p-6">
        <FloatingButtonGroup
          label="Board actions"
          size={size}
          onAction={setLast}
          items={[
            { id: "undo", label: "Undo", icon: <Undo />, iconOnly: true, shortcut: "⌘Z" },
            { id: "redo", label: "Redo", icon: <Redo />, iconOnly: true, shortcut: "⇧⌘Z", disabled: true },
            { type: "separator" },
            { id: "comment", label: "Comment", icon: <Comment />, iconOnly: true, shortcut: "C" },
            { id: "share", label: copied ? "Copied" : "Share", icon: copied ? <Check /> : <Link />, reserveLabels: ["Copied"], onSelect: share },
            { type: "separator" },
            { id: "present", label: "Present", icon: <Play />, pressed: presenting, onSelect: () => setPresenting((v) => !v) },
          ]}
        />
        <div className="flex flex-wrap items-center justify-center gap-6">
          <FloatingButtonGroup
            label="Canvas view"
            orientation="vertical"
            iconOnly
            size={size}
            onAction={setLast}
            items={[
              { id: "zoom-in", label: `Zoom in (${zoom}%)`, icon: <ZoomIn />, shortcut: "+", disabled: zoom >= 200, onSelect: () => setZoom((z) => Math.min(200, z + 25)) },
              { id: "zoom-out", label: `Zoom out (${zoom}%)`, icon: <ZoomOut />, shortcut: "−", disabled: zoom <= 50, onSelect: () => setZoom((z) => Math.max(50, z - 25)) },
              { id: "fit", label: "Fit to screen", icon: <Fit />, shortcut: "⇧1", disabled: zoom === 100, onSelect: () => setZoom(100) },
              { type: "separator" },
              { id: "lock", label: locked ? "Unlock canvas" : "Lock canvas", icon: <Lock />, pressed: locked, onSelect: () => setLocked((v) => !v) },
              { id: "preview", label: "Preview as a viewer", icon: <Eye /> },
            ]}
          />
          <FloatingButtonGroup
            label="Selection"
            variant="floating"
            iconOnly
            size={size}
            onAction={setLast}
            items={[
              { id: "duplicate", label: "Duplicate", icon: <Duplicate />, shortcut: "⌘D" },
              { id: "pin", label: "Pin", icon: <Pin /> },
              { id: "archive", label: "Archive", icon: <Archive /> },
              { type: "separator" },
              { id: "delete", label: "Delete", icon: <Trash />, shortcut: "⌫" },
            ]}
          />
        </div>
        <p className="min-h-5 text-[12.5px] text-muted-foreground tabular-nums" aria-live="polite">
          {last ? `Last action: ${last}` : `Zoom ${zoom}%`}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as FloatingButtonGroupSize)} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
