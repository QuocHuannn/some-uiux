"use client";

import { useState } from "react";
import { BookOpenCheck, Languages, ListChecks, Mail, PenLine, Quote, Sigma } from "lucide-react";
import { PinnedList, type PinnedListItem } from "@/components/ui/some-uiux/pinned-list/pinned-list";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Pinned List";
export const flush = true;

/** A saved-prompt library. Titles and usage lines are our own. */
const PROMPTS: PinnedListItem[] = [
  { id: "tighten", title: "Tighten this paragraph", meta: "Used 41 times · keeps your voice", icon: <PenLine className="size-4" /> },
  { id: "minutes", title: "Turn notes into minutes", meta: "Decisions, owners, dates", icon: <ListChecks className="size-4" /> },
  { id: "reply", title: "Polite no, with an alternative", meta: "Email reply · 3 tones", icon: <Mail className="size-4" /> },
  { id: "translate", title: "Translate, keep the formatting", meta: "Markdown and tables survive", icon: <Languages className="size-4" /> },
  { id: "cite", title: "Find a source for each claim", meta: "Flags what it cannot back up", icon: <Quote className="size-4" /> },
  { id: "explain", title: "Explain the formula in a cell", meta: "Spreadsheets · plain words", icon: <Sigma className="size-4" /> },
  { id: "review", title: "Check a contract clause", meta: "Lists risks, never advises", icon: <BookOpenCheck className="size-4" /> },
];

const LIMITS = [
  { value: "3", label: "3" },
  { value: "5", label: "5" },
];

export default function PinnedListExample() {
  const [pinned, setPinned] = useState<string[]>(["minutes"]);
  const [limit, setLimit] = useState("3");
  const max = Number(limit);

  const changeLimit = (v: string) => {
    setLimit(v);
    // Lowering the cap keeps the earliest pins.
    setPinned((p) => p.slice(0, Number(v)));
  };

  return (
    <div className="mx-auto grid w-full max-w-[440px] gap-3 px-4 py-10">
      <div className="rounded-xl border border-border bg-card p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-baseline justify-between gap-3 px-1 pb-2 pt-1">
          <h3 className="text-[15px] font-semibold tracking-tight">Saved prompts</h3>
          <span className="text-[12px] tabular-nums text-muted-foreground">
            {pinned.length} of {max} pinned
          </span>
        </div>
        <PinnedList items={PROMPTS} pinned={pinned} onPinnedChange={setPinned} maxPinned={max} label="Saved prompts" emptyText="Pin the prompts you reach for; they show first in the composer." />
        <p className="px-1 pt-2 text-[12px] text-muted-foreground">Arrow keys move, P or Enter pins.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Limit">
            <SegmentedControl aria-label="Limit" size="sm" options={LIMITS} value={limit} onValueChange={changeLimit} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
