"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { ProwlingLetters } from "@/components/ui/some-uiux/prowling-letters/prowling-letters";

export const title = "Prowling Letters";
export const flush = true;

/** The first screen of a tool for alerts that waits like a heron. */
export default function ProwlingLettersExample() {
  return (
    <div className="flex min-h-[28rem] flex-col items-start justify-center px-6 pt-8 pb-12 sm:px-12">
      <ProwlingLetters as="h1" className="w-full text-[clamp(2.875rem,11.5vw,7.25rem)] leading-[0.98] font-bold tracking-[-0.035em]">
        Wait quietly. Act once.
      </ProwlingLetters>
      <p className="mt-6 max-w-[46ch] text-pretty text-[15.5px] leading-relaxed text-muted-foreground">Stillwater stands over your alerts all day and only moves for the one that matters.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button>Start watching</Button>
        <Button variant="secondary">See a quiet week</Button>
      </div>
    </div>
  );
}
