"use client";

import { useEffect, useRef, useState } from "react";
import { TakeANumber } from "@/components/ui/some-uiux/take-a-number/take-a-number";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Take a Number";
export const flush = true;

export default function TakeANumberExample() {
  const [serving, setServing] = useState(17);
  // Numbers already handed to people in the room before you arrive.
  const [issued, setIssued] = useState(20);
  const [ticket, setTicket] = useState<number | null>(null);
  const [open, setOpen] = useState<"open" | "closed">("open");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const take = () =>
    new Promise<void>((resolve) => {
      // The dispenser prints for a moment before the ticket comes out.
      timer.current = window.setTimeout(() => {
        const next = issued + 1;
        setIssued(next);
        setTicket(next);
        resolve();
      }, 450);
    });

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="tan-title" className="grid w-full max-w-lg gap-5 rounded-xl border border-border bg-card px-4 pt-4 pb-5 shadow-xs sm:px-6">
          <header className="border-b border-border pb-3">
            <h3 id="tan-title" className="text-[14px] font-medium">
              Portfolio reviews, table 3
            </h3>
            <p className="text-[12.5px] text-muted-foreground">Ten minutes with a senior designer. Keep your ticket; we call numbers in order.</p>
          </header>
          <div className="flex justify-center">
            <TakeANumber label="Portfolio review queue" serving={serving} ticket={ticket} onTake={take} onLeave={() => setTicket(null)} minutesPerTicket={10} closed={open === "closed"} />
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reviewer">
            <Button size="sm" variant="secondary" onClick={() => {
                // Someone else joins the queue each time a number is called, so it never runs dry.
                setServing((s) => s + 1);
                setIssued((n) => n + 1);
              }}>
              Call the next number
            </Button>
          </PanelRow>
          <PanelRow label="Queue">
            <SegmentedControl
              aria-label="Queue"
              size="sm"
              value={open}
              onValueChange={(v) => setOpen(v as typeof open)}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Closed" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
