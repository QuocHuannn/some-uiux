"use client";

import { useState } from "react";
import { LightCurtainText } from "@/components/ui/some-uiux/light-curtain-text/light-curtain-text";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Light Curtain Text";
export const flush = true;

const TRADES = [
  { id: "bakery", name: "Bakery", more: "more bread.", line: "Orders, flour and wages in one book, so the office is done before the second batch." },
  { id: "florist", name: "Florist", more: "more flowers.", line: "Weddings, deliveries and invoices in one book, so the cooler gets your morning." },
  { id: "music", name: "Music school", more: "more music.", line: "Lessons, rooms and fees in one book, so the only thing you chase is the tempo." },
];

/** A landing page that speaks to your trade: the light waits in the headline, and passes when you say who you are. */
export default function LightCurtainTextExample() {
  const [trade, setTrade] = useState<string | null>(null);
  const shown = TRADES.find((t) => t.id === trade) ?? TRADES[0];
  return (
    <div className="flex min-h-[28rem] flex-col items-start justify-center px-6 pt-24 pb-10 sm:px-12">
      <LightCurtainText as="h2" hold={trade === null ? 0.52 : undefined} className="w-full text-[clamp(2.9rem,11.5vw,6.75rem)] leading-[0.98] font-semibold tracking-[-0.045em]">
        Less paper,
        <br />
        {shown?.more}
      </LightCurtainText>
      <p className="mt-6 min-h-[3.2em] max-w-[46ch] text-[15.5px] leading-relaxed text-pretty text-muted-foreground">{shown?.line}</p>
      <div role="group" aria-label="Your trade" className="mt-4 flex flex-wrap gap-2">
        {TRADES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={trade === t.id}
            onClick={() => setTrade(t.id)}
            className={cn("h-10 cursor-pointer rounded-full border px-4 text-[14px] font-medium transition-colors duration-(--su-dur-fast) hover:bg-muted aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground", focusRing)}
          >
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}
