"use client";

import { useState } from "react";
import { ScratchReveal } from "@/components/ui/some-uiux/scratch-reveal/scratch-reveal";

export const title = "Words for the market";
export const flush = true;

const WORDS = [
  { ask: "How much is it?", say: "Quanto costa?", how: "KWAN-to KOS-ta" },
  { ask: "A little less, please", say: "Un po’ meno, per favore", how: "oon po MEH-no, pehr fa-VO-reh" },
  { ask: "May I taste it?", say: "Posso assaggiare?", how: "POS-so as-saj-JA-reh" },
];

export default function WordsForTheMarketExample() {
  const [open, setOpen] = useState(0);
  return (
    <div className="mx-auto w-full max-w-md px-3 py-6 sm:py-10">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Say it in Italian first</h3>
        <p role="status" className="text-[13px] text-muted-foreground tabular-nums">
          {open} of {WORDS.length} checked
        </p>
      </div>
      <ul className="grid gap-4">
        {WORDS.map((w) => (
          <li key={w.ask}>
            <p className="mb-1.5 text-[13.5px] font-medium">{w.ask}</p>
            <ScratchReveal label={`Italian for “${w.ask}”`} foilText="Say it, then scratch" openLabel="Show the answer" brush={30} finish={0.45} footer={w.how} onReveal={() => setOpen((n) => n + 1)}>
              <p lang="it" className="grid min-h-16 place-content-center px-4 py-3 text-center text-[17px] font-medium">
                {w.say}
              </p>
            </ScratchReveal>
          </li>
        ))}
      </ul>
    </div>
  );
}
