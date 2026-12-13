"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RecommendationCard } from "@/components/ui/some-uiux/recommendation-card/recommendation-card";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Recommendation Card";

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RecommendationCardExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (id: string) => {
    setLog(`onSubmit("${id}")`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("The change could not be queued. Try again.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">The orders page takes 6 seconds to load. What should we do?</p>
        <RecommendationCard
          key={run}
          question="How to speed up the orders page"
          title="Add an index on the order date"
          confidence="high"
          id="index"
          alternatives={[
            { id: "cache", label: "Cache the list for five minutes", description: "Fast, but new orders show up late" },
            { id: "paginate", label: "Load 50 orders at a time", description: "Changes how the page scrolls" },
          ]}
          onSubmit={onSubmit}
          disabled={closed}
        >
          Every load sorts 1.2 million rows by date without an index. With one, the same query took 40 ms on a copy of the data. It is one migration and safe to undo.
        </RecommendationCard>
        <p className="min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl
              aria-label="Send"
              size="sm"
              value={send}
              onValueChange={(v) => setSend(v as Send)}
              options={[
                { value: "works", label: "At once" },
                { value: "slow", label: "Slow" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Card">
            <SegmentedControl
              aria-label="Card"
              size="sm"
              value={closed ? "closed" : "open"}
              onValueChange={(v) => setClosed(v === "closed")}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
