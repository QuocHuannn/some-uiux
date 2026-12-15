"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { OrbitMenu, type OrbitAction } from "@/components/ui/some-uiux/orbit-menu/orbit-menu";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { OrbitGlyphs } from "../glyphs";

export const title = "Orbit Menu";
export const flush = true;

const ALL: OrbitAction[] = [
  { id: "favourite", label: "Favourite", icon: OrbitGlyphs.heart, done: "Favourited" },
  { id: "pin", label: "Pin to board", icon: OrbitGlyphs.pin, done: "Pinned" },
  { id: "link", label: "Copy link", icon: OrbitGlyphs.link, done: "Link copied" },
  { id: "duplicate", label: "Duplicate", icon: OrbitGlyphs.copy, done: "Duplicated" },
  { id: "download", label: "Download", icon: OrbitGlyphs.download, done: "Downloaded" },
  { id: "delete", label: "Delete", icon: OrbitGlyphs.trash, done: "Moved to trash", tone: "danger" },
];

const SETS: Record<string, string[]> = {
  "3": ["pin", "link", "delete"],
  "5": ["favourite", "pin", "link", "download", "delete"],
  "6": ALL.map((a) => a.id),
};

export default function OrbitMenuExample() {
  const [count, setCount] = useState("5");
  const [spread, setSpread] = useState("150");
  const [last, setLast] = useState("");
  const actions = ALL.filter((a) => SETS[count]!.includes(a.id));

  return (
    <div className="px-3 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-[420px] flex-col items-center">
        <article className="w-full overflow-hidden rounded-[16px] bg-card shadow-[0_0_0_1px_var(--border),0_10px_30px_-18px_rgb(0_0_0/0.35)]">
          {/* A small moodboard: a landscape tile, a palette strip and a type sample, drawn with theme tokens. */}
          <div aria-hidden="true" className="grid h-36 grid-cols-[1.4fr_1fr] gap-2 bg-muted p-3">
            <svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" className="h-full w-full rounded-[10px] bg-[color-mix(in_srgb,var(--primary)_10%,var(--background))]">
              <circle cx="118" cy="30" r="12" className="fill-[color-mix(in_srgb,var(--primary)_35%,var(--background))]" />
              <path d="M0 86 38 50l26 22 30-34 66 60v22H0z" className="fill-[color-mix(in_srgb,var(--primary)_28%,var(--background))]" />
              <path d="M0 98 52 70l34 18 28-14 46 26v20H0z" className="fill-[color-mix(in_srgb,var(--primary)_55%,var(--background))]" />
            </svg>
            <div className="grid grid-rows-[1fr_auto] gap-2">
              <div className="flex overflow-hidden rounded-[10px]">
                <span className="flex-1 bg-[color-mix(in_srgb,var(--primary)_80%,var(--background))]" />
                <span className="flex-1 bg-[color-mix(in_srgb,var(--primary)_50%,var(--background))]" />
                <span className="flex-1 bg-[color-mix(in_srgb,var(--primary)_25%,var(--background))]" />
                <span className="flex-1 bg-background" />
              </div>
              <div className="rounded-[10px] bg-background px-2.5 py-1.5">
                <p className="text-[15px] leading-tight font-semibold tracking-tight">Aa</p>
                <p className="text-[10.5px] text-muted-foreground">Headline, 32 / 36</p>
              </div>
            </div>
          </div>
          <div className="grid gap-0.5 px-4 py-3">
            <h3 className="truncate text-[14px] font-semibold">Spring launch moodboard</h3>
            <p className="truncate text-[12.5px] text-muted-foreground">Updated by Ines Moreau · 14 images</p>
            <p role="status" className="mt-1 truncate text-[12.5px] text-muted-foreground">
              {last || "Press and slide to an action, or tap to open."}
            </p>
          </div>
        </article>
        <div className="mt-10 mb-2 flex justify-center">
          <OrbitMenu actions={actions} spread={Number(spread)} label="Board actions" announce={false} onAction={(id) => setLast(`Last action: ${ALL.find((a) => a.id === id)?.done}`)} />
        </div>
      </div>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Actions">
            <SegmentedControl
              aria-label="Actions"
              size="sm"
              value={count}
              onValueChange={setCount}
              options={[
                { value: "3", label: "3" },
                { value: "5", label: "5" },
                { value: "6", label: "6" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Arc">
            <SegmentedControl
              aria-label="Arc"
              size="sm"
              value={spread}
              onValueChange={setSpread}
              options={[
                { value: "110", label: "110°" },
                { value: "150", label: "150°" },
                { value: "180", label: "180°" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
