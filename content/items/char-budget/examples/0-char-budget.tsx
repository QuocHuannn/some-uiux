"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CharBudget } from "@/components/ui/some-uiux/char-budget/char-budget";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Char Budget";
export const flush = true;

/** Messages a small bike shop might send; each sample trips a different rule. */
const SAMPLES: Record<string, string> = {
  quotes: "Your bike’s ready at Spoke & Chain — pick-up until 7pm. Questions? Reply “HELP”.",
  emoji: "Tune-up booked for Sat 10:00 🚲 Bring the bike clean please, we charge for degreasing.",
  hidden: "Your code is 482 915. It expires in 10 minutes.\u200B Never share it with anyone.",
  long: "Spring service week: brake bleed, gear tune and a chain check for 39 EUR. Book online or drop by the shop on Harbour Street before Friday; walk-ins are welcome until noon. Mention this text for free valve caps. https://spokeandchain.example/book?utm_source=sms&week=spring",
};
const OPTIONS = [
  { value: "quotes", label: "Curly quotes" },
  { value: "emoji", label: "Emoji" },
  { value: "hidden", label: "Hidden char" },
  { value: "long", label: "Long" },
];

export default function CharBudgetExample() {
  const [sample, setSample] = useState("quotes");
  const [text, setText] = useState(SAMPLES.quotes);
  return (
    <div className="mx-auto grid w-full max-w-[520px] justify-items-center px-4 py-10">
      <CharBudget label="Customer text" value={text} onValueChange={setText} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Sample">
            <SegmentedControl
              aria-label="Sample message"
              size="sm"
              options={OPTIONS}
              value={sample}
              onValueChange={(v) => {
                setSample(v);
                setText(SAMPLES[v]);
              }}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
