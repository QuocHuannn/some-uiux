"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { IconMorph, type IconMorphName } from "@/components/ui/some-uiux/icon-morph/icon-morph";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Icon Morph";

const SIZES = [
  { value: "20", label: "20" },
  { value: "24", label: "24" },
  { value: "32", label: "32" },
];
const STROKES = [
  { value: "1.5", label: "1.5" },
  { value: "1.75", label: "1.75" },
  { value: "2", label: "2" },
];

interface Tile {
  name: IconMorphName;
  /** Captions for off and on. */
  caption: [string, string];
  /** What the button says it does. */
  label: string;
  /** How the button reports the state. */
  aria: "pressed" | "expanded";
  /** Falls back to off by itself after a moment (a copy confirmation). */
  revert?: boolean;
}

const TILES: Tile[] = [
  { name: "menu", caption: ["Menu", "Close"], label: "Menu", aria: "expanded" },
  { name: "play", caption: ["Paused", "Playing"], label: "Play", aria: "pressed" },
  { name: "plus", caption: ["Add to list", "Added"], label: "Add to list", aria: "pressed" },
  { name: "copy", caption: ["Copy command", "Copied"], label: "Copy command", aria: "pressed", revert: true },
  { name: "theme", caption: ["Light", "Dark"], label: "Dark theme", aria: "pressed" },
  { name: "chevron", caption: ["Show details", "Hide details"], label: "Details", aria: "expanded" },
  { name: "bell", caption: ["Alerts off", "Alerts on"], label: "Alerts", aria: "pressed" },
  { name: "heart", caption: ["128 likes", "129 likes"], label: "Like", aria: "pressed" },
];

function TileButton({ tile, size, stroke }: { tile: Tile; size: number; stroke: number }) {
  const [on, setOn] = useState(tile.name === "bell");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const press = () => {
    setOn((v) => !v);
    if (tile.revert) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setOn(false), 1500);
    }
  };
  return (
    <button
      type="button"
      onClick={press}
      aria-label={tile.label}
      aria-pressed={tile.aria === "pressed" ? on : undefined}
      aria-expanded={tile.aria === "expanded" ? on : undefined}
      className={cn(
        "flex h-28 min-w-0 cursor-pointer sm:aspect-square sm:h-auto flex-col items-center justify-center gap-3 rounded-[14px] bg-card px-2 text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)] select-none",
        "transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))] active:scale-[.97] motion-reduce:transition-none motion-reduce:active:scale-100",
        focusRing,
      )}
    >
      <span className="grid h-8 place-items-center">
        <IconMorph name={tile.name} state={on} size={size} strokeWidth={stroke} />
      </span>
      <span aria-hidden="true" className="max-w-full truncate text-[12.5px] text-muted-foreground tabular-nums">
        {tile.caption[on ? 1 : 0]}
      </span>
    </button>
  );
}

export default function IconMorphExample() {
  const [size, setSize] = useState("24");
  const [stroke, setStroke] = useState("1.75");
  return (
    <>
      <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-2.5 p-4 sm:grid-cols-4 sm:p-6">
        {TILES.map((t) => (
          <TileButton key={t.name} tile={t} size={Number(size)} stroke={Number(stroke)} />
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={setSize} options={SIZES} />
          </PanelRow>
          <PanelRow label="Stroke">
            <SegmentedControl aria-label="Stroke" size="sm" value={stroke} onValueChange={setStroke} options={STROKES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
