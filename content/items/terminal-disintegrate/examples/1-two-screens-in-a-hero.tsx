"use client";

import { TerminalDisintegrate, type TerminalScreen } from "@/components/ui/some-uiux/terminal-disintegrate/terminal-disintegrate";

export const title = "Two screens in a hero";
export const flush = true;

const BEFORE = [
  "$ queue status",
  "",
  "  jobs waiting ......... 18,402",
  "  oldest ............... 3h 12m",
  "  workers .............. 4 / 4 busy",
  "",
  "  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░",
  "",
  "  ! backlog growing 6% an hour",
];
const AFTER = [
  "$ queue status",
  "",
  "  jobs waiting ......... 0",
  "  oldest ............... -",
  "  workers .............. 2 / 12 busy",
  "",
  "  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░",
  "",
  "  ✓ autoscaling on since tuesday",
];

const SCREENS: TerminalScreen[] = [
  { label: "Before autoscaling", lines: BEFORE },
  { label: "After autoscaling", lines: AFTER },
];

export default function HeroExample() {
  return (
    <div className="px-4 py-8">
      <div className="mx-auto grid max-w-[760px] items-center gap-6 rounded-3xl border border-border bg-muted/40 p-6 sm:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">New in version 4</p>
          <h3 className="mt-1 text-2xl font-semibold tracking-tight">Queues that drain themselves</h3>
          <p className="mt-2 text-sm text-muted-foreground">Workers scale with the backlog, so a busy morning no longer means an afternoon of waiting.</p>
        </div>
        <TerminalDisintegrate screens={SCREENS} chrome={false} sweep={5000} hold={1400} turbulence={16} label="Queue before and after autoscaling" className="h-[220px] border-transparent bg-foreground text-background" />
      </div>
    </div>
  );
}
