"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { TokenStream } from "@/components/ui/some-uiux/text-animation/token-stream";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "A stream that stalls";
export const flush = true;

const REPLY =
  "The Friday delivery to the Da Nang shop is short by 14 boxes. Eleven are still at the depot, because the second pallet was scanned but never loaded. The other three were returned as damaged on Wednesday. I can book the pallet on tomorrow's 7:40 truck and ask the supplier for a credit note.";
// Where this demo's stream waits, as a model does while it calls a tool.
const STALL = REPLY.indexOf(" The other three");

export default function TokenStreamStall() {
  // Starts written out, so the page has something to read; the buttons stream it again.
  const [at, setAt] = useState(REPLY.length);
  const [phase, setPhase] = useState<"done" | "writing" | "stalled">("done");

  // Your stream appends chunks of any size; this one makes some up.
  useEffect(() => {
    if (phase !== "writing") return;
    const t = setTimeout(
      () => {
        const next = Math.min(REPLY.length, at + 4 + ((at * 7) % 9));
        if (at < STALL && next >= STALL) {
          setAt(STALL);
          setPhase("stalled");
        } else {
          setAt(next);
          if (next === REPLY.length) setPhase("done");
        }
      },
      45 + ((at * 13) % 60),
    );
    return () => clearTimeout(t);
  }, [at, phase]);

  return (
    <>
      <div className="mx-auto w-full max-w-[600px] px-4 py-10">
        <div className="ms-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[14px] leading-6">Why is the Da Nang order short?</div>
        {/* The full reply holds the space, so the page does not grow under the words. */}
        <div className="mt-5 grid text-[14.5px] leading-7">
          <p className="[grid-area:1/1]">
            <TokenStream text={REPLY.slice(0, at)} simulate={false} streaming={phase !== "done"} />
          </p>
          <span aria-hidden className="invisible whitespace-pre-wrap select-none [grid-area:1/1]">
            {REPLY}
          </span>
        </div>
        <p role="status" className="mt-3 text-[12.5px] text-muted-foreground">
          {phase === "stalled" ? "Checking the returns list" : phase === "writing" ? "Writing" : "Read the depot scan log and the returns list"}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setAt(0);
              setPhase("writing");
            }}
          >
            Stream again
          </Button>
          <Button variant="secondary" size="sm" disabled={phase !== "stalled"} onClick={() => setPhase("writing")}>
            Let it go on
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
