"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ItemCarousel, type CarouselItem } from "@/components/ui/some-uiux/item-carousel/item-carousel";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Item Carousel";

const VENUES: CarouselItem[] = [
  { id: "loft", name: "Harbour loft", subtitle: "Seats 24 · by the water", price: "€1,900 a day", image: "/demo/workspace/harbour-morning.webp", imageAlt: "Boats moored along a harbour wall at sunrise", badge: "Best match" },
  { id: "garden", name: "Garden room", subtitle: "Seats 16 · big windows", price: "€1,200 a day", image: "/demo/workspace/window-light.webp", imageAlt: "A bright room with a wooden desk by a window" },
  { id: "kitchen", name: "Long table kitchen", subtitle: "Seats 14 · lunch included", price: "€1,450 a day", image: "/demo/workspace/kitchen-table.webp", imageAlt: "A wooden kitchen table with a bowl of fruit" },
  { id: "studio", name: "Team studio", subtitle: "Seats 30 · screens in every room", price: "€2,300 a day", image: "/demo/workspace/team-offsite.webp", imageAlt: "A team talking around a long table" },
  { id: "bridge", name: "Bridge house", subtitle: "Seats 20 · evening events", price: "€1,700 a day", image: "/demo/workspace/bridge-dusk.webp", imageAlt: "A stone bridge over a river at dusk", unavailable: true },
];

type Send = "works" | "slow" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ItemCarouselExample() {
  const [send, setSend] = useState<Send>("slow");
  const [closed, setClosed] = useState(false);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onSubmit = async (id: string) => {
    setLog(`onSubmit("${id}")`);
    if (send === "works") return;
    await wait(send === "slow" ? 1400 : 900);
    if (send === "fails") throw new Error("That date was just taken. Pick another venue or day.");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Find a venue for 14 people on the 12th</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">Five places have room that day. I can hold one for 48 hours.</p>
        <ItemCarousel key={run} title="Venues on the 12th" items={VENUES} chooseLabel="Hold" submittedLabel="Holding" onSubmit={onSubmit} disabled={closed} />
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
