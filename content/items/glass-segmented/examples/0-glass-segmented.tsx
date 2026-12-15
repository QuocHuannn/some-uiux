"use client";

import { useState } from "react";
import { GlassSegmented } from "@/components/ui/some-uiux/glass-segmented/glass-segmented";
import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glass Segmented";
export const flush = true;

const VIEWS = {
  original: { note: "As captured", filter: "none" },
  depth: { note: "Estimated depth, near is bright", filter: "grayscale(1) contrast(1.35) brightness(1.05)" },
  segments: { note: "Regions found by the vision model", filter: "saturate(2.2) hue-rotate(-28deg) contrast(1.1)" },
  labels: { note: "3 objects tagged", filter: "brightness(0.92)" },
} as const;
type View = keyof typeof VIEWS;

const LABELS = [
  { text: "bridge", left: "18%", top: "44%" },
  { text: "water", left: "58%", top: "74%" },
  { text: "street light", left: "70%", top: "38%" },
];

export default function GlassSegmentedExample() {
  const [view, setView] = useState<View>("original");
  const [size, setSize] = useState<"sm" | "md">("md");
  const [width, setWidth] = useState<"fit" | "full">("fit");

  return (
    <>
      <div className="px-3 py-8 sm:px-6 sm:py-10">
        <div className="relative isolate mx-auto aspect-[4/5] w-full max-w-[26rem] overflow-hidden rounded-[22px] shadow-[0_0_0_1px_var(--border)] sm:aspect-square">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/demo/workspace/harbour-morning.webp"
            alt="Harbour at morning with boats on still water"
            style={{ filter: VIEWS[view].filter }}
            className="absolute inset-0 -z-10 size-full object-cover transition-[filter] duration-(--su-dur-slow) motion-reduce:transition-none"
          />
          <GlassSurface material="thick" elevation="sm" className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-[14px] px-3 py-2">
            <p className="text-[14px] font-semibold tracking-tight">Harbour, 06:40</p>
            <p aria-live="polite" className="text-[12.5px] text-foreground/75">
              {VIEWS[view].note}
            </p>
          </GlassSurface>
          {view === "labels" &&
            LABELS.map((l) => (
              <span key={l.text} style={{ left: l.left, top: l.top }} className="absolute rounded-full bg-[color-mix(in_oklab,var(--background)_85%,transparent)] px-2 py-0.5 text-[11.5px] font-medium text-foreground shadow-[0_0_0_1px_var(--border)]">
                {l.text}
              </span>
            ))}
          <div className={width === "full" ? "absolute inset-x-3 top-3" : "absolute inset-x-3 top-3 flex justify-center"}>
            <GlassSegmented
              label="Image view"
              size={size}
              fullWidth={width === "full"}
              value={view}
              onValueChange={(v) => setView(v as View)}
              options={[
                { value: "original", label: "Original" },
                { value: "depth", label: "Depth" },
                { value: "segments", label: "Regions" },
                { value: "labels", label: "Tags", badge: 3 },
              ]}
            />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as "sm" | "md")}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Width">
            <SegmentedControl
              aria-label="Width"
              size="sm"
              value={width}
              onValueChange={(v) => setWidth(v as "fit" | "full")}
              options={[
                { value: "fit", label: "Fit content" },
                { value: "full", label: "Full width" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
