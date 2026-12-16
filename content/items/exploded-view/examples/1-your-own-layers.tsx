"use client";

import { useState } from "react";
import { ExplodedView, type ExplodedLayer } from "@/components/ui/some-uiux/exploded-view/exploded-view";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own layers";

const LAYERS: ExplodedLayer[] = [
  {
    id: "card",
    name: "Card",
    detail: "One radius, one border",
    body: "The plate everything rests on: a single surface colour and a hairline, nothing else.",
    art: <div className="absolute inset-0 rounded-[28px] border border-border bg-card" />,
  },
  {
    id: "copy",
    name: "Copy",
    detail: "Two sizes of type",
    body: "A headline and one line under it. Two sizes are enough when the spacing does the rest.",
    art: (
      <div className="absolute inset-x-7 top-8 text-foreground">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Plan for teams</p>
        <p className="mt-2 text-[26px] leading-tight font-semibold tracking-tight">$18 a seat, billed yearly</p>
        <p className="mt-2 text-[13px] text-muted-foreground">Shared projects, roles and an audit trail.</p>
      </div>
    ),
  },
  {
    id: "action",
    name: "Action",
    detail: "The one button",
    body: "The button is the last layer on purpose: it is the only thing on the card that asks for anything.",
    art: <div className="absolute inset-x-7 bottom-8 grid h-11 place-items-center rounded-xl bg-primary text-[14px] font-medium text-primary-foreground">Start a trial</div>,
  },
];

export default function ExplodedViewOwnLayers() {
  const [stop, setStop] = useState(0);
  return (
    <>
      <ExplodedView
        title="A pricing card, three layers"
        description="Any markup can be a layer. These three are plain divs laid out at 340 by 300."
        layers={LAYERS}
        size={[340, 300]}
        captions={{ assembled: { title: "The finished card", body: "Scroll to lift its three layers apart." }, reassembled: { title: "Back as one card", body: "Plate, words, action: read in that order." } }}
        length={0.6}
        onStopChange={setStop}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onStopChange">
            <span className="text-[13px] tabular-nums text-muted-foreground">stop {stop}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
