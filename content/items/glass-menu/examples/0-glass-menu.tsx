"use client";

import { useState } from "react";
import { Copy, Download, ImageUpscale, Layers, LayoutGrid, Sparkles, Trash2 } from "lucide-react";
import { GlassMenu, type GlassMenuSection } from "@/components/ui/some-uiux/glass-menu/glass-menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glass Menu";
export const flush = true;

type Backdrop = "photo" | "colour";

export default function GlassMenuExample() {
  const [align, setAlign] = useState<"start" | "end">("end");
  const [backdrop, setBackdrop] = useState<Backdrop>("photo");
  const [showPrompt, setShowPrompt] = useState(true);
  const [last, setLast] = useState("Nothing yet");

  const sections: GlassMenuSection[] = [
    {
      id: "make",
      items: [
        { id: "upscale", label: "Upscale 2×", icon: <ImageUpscale />, shortcut: "⌘U" },
        { id: "variations", label: "Make variations", icon: <Sparkles />, shortcut: "⌘J" },
        { id: "reference", label: "Use as reference", icon: <Copy /> },
        {
          id: "board",
          label: "Add to board",
          icon: <LayoutGrid />,
          items: [
            { id: "board-mood", label: "Moodboard" },
            { id: "board-spring", label: "Spring campaign" },
            { id: "board-client", label: "Client picks" },
            { id: "board-new", label: "New board…" },
          ],
        },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        { id: "prompt", label: "Show prompt", icon: <Layers />, checked: showPrompt, keepOpen: true },
        { id: "download", label: "Download PNG", icon: <Download />, shortcut: "⇧⌘S" },
      ],
    },
    { id: "danger", items: [{ id: "delete", label: "Delete image", icon: <Trash2 />, danger: true, shortcut: "⌫" }] },
  ];

  return (
    <>
      <div className="px-3 py-8 sm:px-6 sm:py-10">
        <div className="relative isolate mx-auto min-h-[25rem] w-full max-w-[38rem] overflow-hidden rounded-[22px] shadow-[0_0_0_1px_var(--border)] sm:aspect-[16/10]">
          {backdrop === "photo" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/demo/workspace/bridge-dusk.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10"
              style={{
                background:
                  "radial-gradient(45% 55% at 20% 25%, var(--chart-1), transparent 70%), radial-gradient(40% 50% at 80% 65%, var(--chart-2), transparent 70%), radial-gradient(35% 45% at 50% 95%, var(--chart-4), transparent 70%), var(--muted)",
              }}
            />
          )}
          <div className={align === "end" ? "absolute top-3 right-3" : "absolute top-3 left-3"}>
            <GlassMenu
              label="Image actions"
              align={align}
              sections={sections}
              onSelect={(id, item) => {
                if (id === "prompt") setShowPrompt((v) => !v);
                setLast(id === "prompt" ? (showPrompt ? "Prompt hidden" : "Prompt shown") : item.label);
              }}
            >
              Stone bridge, dusk
            </GlassMenu>
          </div>
          {showPrompt && (
            <p className="absolute bottom-3 left-3 max-w-[min(22rem,calc(100%-1.5rem))] rounded-xl bg-[color-mix(in_oklab,var(--background)_82%,transparent)] px-3 py-2 text-[12.5px] leading-[1.45] text-foreground backdrop-blur-md">
              <span className="font-medium">Prompt</span> · old stone bridge over still water at dusk, long exposure, warm lamp light
            </p>
          )}
        </div>
        <p aria-live="polite" className="mt-3 text-center text-[12.5px] text-muted-foreground">
          Last action: <span className="font-medium text-foreground">{last}</span>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Align">
            <SegmentedControl
              aria-label="Align"
              size="sm"
              value={align}
              onValueChange={(v) => setAlign(v as "start" | "end")}
              options={[
                { value: "start", label: "Start" },
                { value: "end", label: "End" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Backdrop">
            <SegmentedControl
              aria-label="Backdrop"
              size="sm"
              value={backdrop}
              onValueChange={(v) => setBackdrop(v as Backdrop)}
              options={[
                { value: "photo", label: "Photo" },
                { value: "colour", label: "Colour" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
