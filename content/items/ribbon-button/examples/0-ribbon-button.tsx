"use client";

import { useState } from "react";
import { RibbonButton } from "@/components/ui/some-uiux/ribbon-button/ribbon-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Ribbon Button";
export const flush = true;

export default function RibbonButtonExample() {
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState<"sent" | "lost">("sent");
  return (
    <>
      <div className="mx-auto w-full max-w-[400px] px-5 py-8 sm:py-10">
        <section className="rounded-[26px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/.04),0_24px_48px_-28px_rgb(0_0_0/.28)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/stationery/notebook.webp" alt="A moss green notebook" className="aspect-[16/10] w-full rounded-t-[25px] object-cover" />
          <div className="px-5 pt-5 pb-3">
            <h3 className="text-[19px] font-semibold tracking-[-0.018em]">A gift for Ines</h3>
            <dl className="mt-3 mb-6 grid gap-1.5 text-[13.5px]">
              {[
                ["Inside", "Field notebook, moss"],
                ["Card", "“For your next map.”"],
                ["Arrives", "Friday 3 April"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-end">{v}</dd>
                </div>
              ))}
            </dl>
            <RibbonButton
              key={round}
              className="max-w-none"
              ribbonColor="oklch(0.6 0.19 25)"
              workingLabel="Wrapping it up"
              doneLabel="On its way to Ines"
              hint="Pull an end, or press"
              onFinish={async () => {
                // Stands in for your own call.
                await new Promise((r) => setTimeout(r, 1300));
                if (answer === "lost") return "The shop did not answer. Nothing was sent.";
              }}
            >
              Send the gift
            </RibbonButton>
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="The shop">
            <SegmentedControl aria-label="The shop" value={answer} onValueChange={(v) => setAnswer(v as "sent" | "lost")} options={[{ value: "sent", label: "Answers" }, { value: "lost", label: "Does not" }]} />
          </PanelRow>
          <PanelRow label="Again">
            <Button size="sm" variant="secondary" onClick={() => setRound((n) => n + 1)}>
              Tie it again
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
