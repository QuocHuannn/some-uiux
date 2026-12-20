"use client";

import { useState } from "react";
import { TerminalDisintegrate, type TerminalScreen } from "@/components/ui/some-uiux/terminal-disintegrate/terminal-disintegrate";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Terminal Disintegrate";
export const flush = true;

const W = 42;
/** A row inside the frame: text padded to the inner width. */
const row = (text = "") => `│ ${text.padEnd(W - 4)} │`;
const split = (left: string, right: string) => row(left + right.padStart(W - 4 - left.length));
const top = (title: string) => `╭─ ${title} ${"─".repeat(W - 5 - title.length)}╮`;
const rule = () => `├${"─".repeat(W - 2)}┤`;
const bottom = () => `╰${"─".repeat(W - 2)}╯`;
const bar = (share: number, width = 14) => "█".repeat(Math.round(share * width)).padEnd(width, "░");
const SPARK = "▁▂▃▄▅▆▇█";
const spark = (vals: number[]) => vals.map((v) => SPARK[Math.min(7, Math.floor(v * 8))]).join("");

const SCREENS: TerminalScreen[] = [
  {
    label: "Build",
    lines: [
      top("pipeline · atlas-web"),
      split("run 2041", "main @ 8c1f2e"),
      rule(),
      split(`● install  ${bar(1)}`, "0:41"),
      split(`● lint     ${bar(1)}`, "0:18"),
      split(`● test     ${bar(1)}`, "2:06"),
      split(`◐ bundle   ${bar(0.64)}`, "1:12"),
      split(`○ deploy   ${bar(0)}`, "--"),
      rule(),
      row("tests   1,284 passed · 0 failed"),
      row("cache   87% hit"),
      row(),
      row("> bundling route chunks…"),
      row("> 214 modules · 3 workers"),
      row(),
      split("elapsed 4:17", "eta 0:52"),
      bottom(),
    ],
  },
  {
    label: "Latency",
    lines: [
      top("edge latency · p95"),
      split("last 30 min", "region: all"),
      rule(),
      row(),
      row(`  ${spark([0.3, 0.32, 0.35, 0.3, 0.42, 0.5, 0.62, 0.78, 0.95, 0.88, 0.7, 0.52, 0.4, 0.36, 0.33, 0.31, 0.3, 0.29, 0.3, 0.28, 0.27, 0.29, 0.28, 0.27, 0.26, 0.27, 0.26, 0.25, 0.26, 0.25])}`),
      row(`  ${spark([0.2, 0.22, 0.21, 0.2, 0.25, 0.31, 0.4, 0.52, 0.66, 0.6, 0.48, 0.36, 0.3, 0.26, 0.24, 0.22, 0.21, 0.2, 0.21, 0.2, 0.19, 0.2, 0.2, 0.19, 0.18, 0.19, 0.18, 0.18, 0.19, 0.18])}`),
      row(),
      rule(),
      split("frankfurt  ▇▇▇▇▇▇▇▇▇▇·····", "212 ms"),
      split("singapore  ▇▇▇▇▇▇▇▇▇▇▇▇▇··", "268 ms"),
      split("são paulo  ▇▇▇▇▇▇▇▇▇▇▇▇▇▇·", "301 ms"),
      split("virginia   ▇▇▇▇▇▇▇▇·······", "174 ms"),
      rule(),
      row("spike 14:32 · cold cache after deploy"),
      row("recovered in 6 min"),
      bottom(),
    ],
  },
  {
    label: "All clear",
    lines: [
      top("status"),
      row(),
      row("   ▄▀▄ █   █     ▄▀▀ █   █▀▀ ▄▀▄ █▀▄"),
      row("   █▀█ █   █     █   █   █▀  █▀█ █▀▄"),
      row("   ▀ ▀ ▀▀▀ ▀▀▀    ▀▀ ▀▀▀ ▀▀▀ ▀ ▀ ▀ ▀"),
      row(),
      rule(),
      split("uptime 30d", "99.98%"),
      split("open incidents", "0"),
      split("error budget left", `${bar(0.81, 10)} 81%`),
      rule(),
      row("next deploy window  thu 10:00"),
      row("on call             ines · kofi"),
      row(),
      row("· · · nothing to page about · · ·"),
      row(),
      bottom(),
    ],
  },
];

type Look = "card" | "inverse" | "lime";
const LOOKS: Record<Look, string> = {
  card: "",
  inverse: "bg-foreground text-background",
  lime: "border-transparent bg-[#d6f36b] text-[#17451f] dark:bg-[#17451f] dark:text-[#d6f36b]",
};

export default function TerminalDisintegrateExample() {
  const [look, setLook] = useState<Look>("lime");
  const [auto, setAuto] = useState(true);
  return (
    <>
      <div className="px-4 py-8">
        <TerminalDisintegrate key={String(auto)} screens={SCREENS} autoPlay={auto} label="Ops terminal" className={`mx-auto h-[460px] max-w-[760px] ${LOOKS[look]}`} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Look">
            <SegmentedControl aria-label="Look" size="sm" value={look} onValueChange={(v) => setLook(v as Look)} options={[{ value: "lime", label: "Phosphor" }, { value: "card", label: "Card" }, { value: "inverse", label: "Inverse" }]} />
          </PanelRow>
          <PanelRow label="Sweep">
            <Switch checked={auto} onCheckedChange={setAuto} label="Play on its own" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
