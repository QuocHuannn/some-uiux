"use client";

import { useState } from "react";
import { ScratchReveal } from "@/components/ui/some-uiux/scratch-reveal/scratch-reveal";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Who do you buy for?";
export const flush = true;

/** Drawn once, before anyone looks. Everybody buys for one person, and nobody for themselves. */
const DRAW: Record<string, { name: string; likes: string }> = {
  Noor: { name: "Uncle Piet", likes: "Birds, black tea, anything with a map on it" },
  Piet: { name: "Sanne", likes: "Wool socks and very dark chocolate" },
  Sanne: { name: "Noor", likes: "A plant that is hard to kill" },
};

export default function WhoDoYouBuyForExample() {
  const [me, setMe] = useState("Noor");
  const [seen, setSeen] = useState<string[]>([]);
  const draw = DRAW[me]!;
  return (
    <div className="mx-auto w-full max-w-sm px-3 py-6 sm:py-10">
      <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Presents on New Year’s Eve</h3>
      <p className="mt-1 mb-4 text-[13px] leading-relaxed text-muted-foreground">Up to €20 each. Pick your own name, and make sure nobody looks over your shoulder.</p>
      <SegmentedControl aria-label="Your name" className="mb-3 w-full" value={me} onValueChange={setMe} options={Object.keys(DRAW).map((v) => ({ value: v, label: v }))} />
      <ScratchReveal key={me} label={`The person ${me} buys for`} foilText={`For ${me}’s eyes only`} openLabel="Just show me" defaultRevealed={seen.includes(me)} onReveal={() => setSeen((s) => [...s, me])} footer="Tell nobody.">
        <div className="grid min-h-32 place-content-center gap-1 p-4 text-center">
          <p className="text-[22px] font-semibold tracking-[-0.02em]">{draw.name}</p>
          <p className="text-[13px] text-pretty text-muted-foreground">Likes: {draw.likes.charAt(0).toLowerCase() + draw.likes.slice(1)}</p>
        </div>
      </ScratchReveal>
    </div>
  );
}
