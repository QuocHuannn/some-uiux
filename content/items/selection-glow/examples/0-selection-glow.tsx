"use client";

import { useRef } from "react";
import { SelectionGlow } from "@/components/ui/some-uiux/selection-glow/selection-glow";

export const title = "Selection Glow";

/** Opened from a shared quote: the line that was sent is lit, and any words you select take the fire over. */
export default function SelectionGlowExample() {
  const shared = useRef<HTMLElement>(null);
  return (
    <SelectionGlow passage={shared} className="mx-auto w-full max-w-[36rem] py-6">
      <p className="text-[13.5px] font-medium text-muted-foreground">Ines sent you a line from this story</p>
      <h3 className="mt-2 text-balance text-[30px] leading-[1.1] font-semibold tracking-[-0.025em] sm:text-[36px]">You feed the fire, then you listen to it</h3>
      <div className="mt-5 grid gap-4 text-pretty text-[16.5px] leading-[1.75]">
        <p>
          By two in the morning nobody reads the gauge any more.{" "}
          <mark ref={shared} className="bg-transparent text-inherit">
            A good fire has a sound, low and even, like someone breathing in the next room.
          </mark>{" "}
          When it changes, you put on the gloves.
        </p>
        <p>The ash that lands on the pots will melt by dawn and run down their sides. That is the glaze. Nothing else was painted on.</p>
      </div>
      <p className="mt-6 text-[13.5px] text-muted-foreground">Select any other words to see them catch.</p>
    </SelectionGlow>
  );
}
