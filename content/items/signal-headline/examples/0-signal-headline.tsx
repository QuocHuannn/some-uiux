"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SignalHeadline } from "@/components/ui/some-uiux/signal-headline/signal-headline";

export const title = "Signal Headline";
export const flush = true;

/** An off-air page: the headline hangs half received until someone tunes in. */
export default function SignalHeadlineExample() {
  const [on, setOn] = useState(false);
  return (
    <div className="flex min-h-[27rem] flex-col items-start justify-center px-6 py-14 sm:min-h-[30rem] sm:px-12">
      <p className="text-[13.5px] font-medium text-muted-foreground" aria-live="polite">
        {on ? "On air, 96.2 MHz" : "Between programmes, 96.2 MHz"}
      </p>
      <SignalHeadline progress={on ? 1 : 0.64} className="mt-4 text-[clamp(3.25rem,11vw,7.5rem)] leading-[0.92] font-semibold tracking-[-0.045em]">
        Radio for
        <br />
        people awake
      </SignalHeadline>
      <p className="mt-6 max-w-[44ch] text-pretty text-[15.5px] leading-relaxed text-muted-foreground">Radio for people awake: six hours of quiet records and long letters, from midnight until the first trams.</p>
      <Button className="mt-6" onClick={() => setOn((v) => !v)}>
        {on ? "Switch off" : "Tune in"}
      </Button>
    </div>
  );
}
