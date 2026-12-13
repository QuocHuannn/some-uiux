"use client";

import { ExtrudedText } from "@/components/ui/some-uiux/extruded-text/extruded-text";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Shortcuts launch hero";
export const flush = true;

const KEYS = [
  { keys: ["⌘", "K"], does: "Ask the agent anything" },
  { keys: ["⌘", "↵"], does: "Run the plan" },
  { keys: ["Esc"], does: "Stop a run mid-step" },
];

export default function ExtrudedTextShortcutHero() {
  return (
    <section className="mx-auto grid w-full max-w-[760px] gap-10 px-6 py-14 sm:py-16">
      <div className="grid justify-items-start gap-4">
        <p className="text-[12.5px] font-medium tracking-wide text-muted-foreground uppercase">New in 2.4</p>
        <ExtrudedText as="h3" text="Keyboard first" depth={10} length={0.16} accent="var(--chart-1)" className="text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[64px]" />
        <p className="max-w-[48ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Every action in the console has a shortcut. Start, steer and stop your agents without reaching for the mouse.</p>
        <div className="mt-1 flex flex-wrap gap-2">
          <Button>Open the console</Button>
          <Button variant="secondary">See all shortcuts</Button>
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {KEYS.map((k) => (
          <li key={k.does} className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <span className="flex shrink-0 gap-1">
              {k.keys.map((key) => (
                <kbd key={key} className="grid h-7 min-w-7 place-items-center rounded-md border border-border bg-muted px-1.5 font-sans text-[12.5px] font-medium text-foreground shadow-[0_1px_0_var(--border)]">
                  {key}
                </kbd>
              ))}
            </span>
            <span className="text-[13px] text-muted-foreground">{k.does}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
