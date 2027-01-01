"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ProwlingLetters, type ProwlingLettersHandle } from "@/components/ui/some-uiux/prowling-letters/prowling-letters";

export const title = "Page not found";
export const flush = true;

/** An error page with someone still looking for the page. */
export default function PageNotFoundExample() {
  const bird = useRef<ProwlingLettersHandle>(null);
  const [tries, setTries] = useState(0);
  return (
    <div className="flex min-h-[30rem] flex-col items-center justify-center px-6 py-10 text-center">
      <ProwlingLetters ref={bird} as="h1" side="center" callLabel={null} onStrike={() => setTries((n) => n + 1)} className="w-full text-[clamp(7rem,30vw,13rem)] leading-[0.9] font-extrabold tracking-[-0.03em]">
        404
      </ProwlingLetters>
      <p className="mt-5 text-lg font-semibold text-balance">There is no page here</p>
      <p className="mt-1.5 max-w-[40ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">It may have moved, or the address has a typo. We had someone check.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button>Go to the start page</Button>
        <Button variant="secondary" onClick={() => bird.current?.call()}>
          Check again
        </Button>
      </div>
      <p className="mt-4 min-h-5 text-[13px] text-muted-foreground tabular-nums">{tries ? `Checked ${tries === 1 ? "once" : `${tries} times`}. Still nothing.` : null}</p>
    </div>
  );
}
