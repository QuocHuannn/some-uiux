"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Masonry } from "@/components/ui/some-uiux/masonry/masonry";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Many items, Tab order";

const TOPICS = ["Billing", "Onboarding", "Search", "Exports", "Alerts", "Roles", "Webhooks", "Audit log", "Themes", "Imports"];
const LINES = [
  "Short one.",
  "A card with a couple of lines of text so it stands a little taller than the rest.",
  "Medium length text that wraps once or twice.",
  "The tallest kind of card here: several sentences that wrap over four or five lines in a narrow column, so the next card has to find the shortest column to keep the grid even.",
];

const card = (i: number) => ({ id: i, topic: TOPICS[i % TOPICS.length]!, text: LINES[(i * 7) % LINES.length]! });

export default function ManyItemsExample() {
  const [items, setItems] = useState(() => Array.from({ length: 40 }, (_, i) => card(i)));
  const [opened, setOpened] = useState<number | null>(null);

  return (
    <div className="flex w-full flex-col gap-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setItems((l) => [...l, ...Array.from({ length: 12 }, (_, k) => card(l.length + k))])}>
          Add 12
        </Button>
        <Button variant="secondary" size="sm" disabled={items.length === 0} onClick={() => setItems((l) => l.slice(0, -12))}>
          Remove 12
        </Button>
        <span className="ml-auto text-[12.5px] text-muted-foreground tabular-nums" aria-live="polite">
          {items.length} cards{opened !== null && ` · opened #${opened + 1}`}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="m-0 rounded-[12px] border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">No cards. Add some to fill the grid.</p>
      ) : (
        <Masonry role="list" aria-label="Cards" columns={{ 0: 2, 560: 3, 840: 4 }} gap={8}>
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setOpened(it.id)}
              className={cn(
                "block w-full cursor-pointer rounded-[12px] border border-border bg-card p-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] motion-reduce:transition-none",
                focusRing,
              )}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-medium">{it.topic}</span>
                <span className="text-[11.5px] text-muted-foreground tabular-nums">#{it.id + 1}</span>
              </span>
              <span className="mt-1 block text-[12.5px] leading-[18px] text-muted-foreground">{it.text}</span>
            </button>
          ))}
        </Masonry>
      )}
    </div>
  );
}
