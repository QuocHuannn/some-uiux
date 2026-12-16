"use client";

import { useRef, useState } from "react";
import { DeliveryTracker, type DeliveryStatus, type Point } from "@/components/ui/some-uiux/delivery-tracker/delivery-tracker";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your dispatch feed";

const STAGES = [
  { id: "packed", label: "Packed" },
  { id: "van", label: "In the van" },
  { id: "handed", label: "Handed over" },
];

const ROUTE: Point[] = [
  [24, 40],
  [140, 40],
  [140, 104],
  [298, 104],
];

const FEED: DeliveryStatus[] = [
  {
    stage: 0,
    headline: "Packed and waiting for the van",
    detail: "Sealed with a water tube so the stems stay fresh on a long route of eleven stops this morning",
    eta: "11:20",
    minutesAway: 95,
    route: 0,
    updates: [{ id: "f1", at: "09:31", title: "Bouquet wrapped", note: "Card message checked: \"Happy 40th, Marguerite-Antoinette Vandersteenhoven-Okonkwo!\"" }],
  },
  {
    stage: 1,
    headline: "Your parcel is three stops away",
    eta: "10:58",
    minutesAway: 21,
    route: 0.62,
    updates: [
      { id: "f2", at: "10:34", title: "Out with Lucia", note: "Van 12, refrigerated" },
      { id: "f1", at: "09:31", title: "Bouquet wrapped" },
    ],
  },
  {
    stage: 2,
    headline: "Handed to a neighbour",
    detail: "Number 14 signed for it",
    route: 1,
    updates: [
      { id: "f3", at: "10:55", title: "Delivered next door", note: "Signed by R. Haddad" },
      { id: "f2", at: "10:34", title: "Out with Lucia", note: "Van 12, refrigerated" },
      { id: "f1", at: "09:31", title: "Bouquet wrapped" },
    ],
  },
];

function later(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourDispatchFeedExample() {
  const [step, setStep] = useState(0);
  const [line, setLine] = useState("ok");
  const lineRef = useRef(line);
  const [log, setLog] = useState("Nothing sent yet");
  return (
    <>
      <DeliveryTracker
        className="mx-auto"
        status={FEED[step]}
        stages={STAGES}
        route={ROUTE}
        order={{
          id: "B-2207",
          merchant: "Wild Iris Florist",
          items: [
            { id: "b1", name: "Seasonal bouquet, large", qty: 1, note: "Peonies swapped for ranunculus" },
            { id: "b2", name: "Glass vase", qty: 1 },
          ],
          total: "£64.00",
          address: "14 Harrow Lane, ring the side gate",
        }}
        courier={{ name: "Lucia Ferreira-Bastos", vehicle: "Van 12" }}
        quickReplies={["Please leave it with number 14", "Call when you're outside"]}
        onMessage={async (text, signal) => {
          await later(700, signal);
          if (lineRef.current === "down") throw new Error("Dispatch is offline");
          setLog(`Sent: ${text}`);
          return "Message received by dispatch. Lucia will see it at her next stop.";
        }}
        onCall={async (signal) => {
          await later(1200, signal);
          if (lineRef.current === "down") throw new Error("No answer");
        }}
        onHangUp={(s) => setLog(`Call lasted ${s} s`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Feed">
            <Button size="sm" variant="secondary" onClick={() => setStep((s) => (s + 1) % FEED.length)}>
              {step === FEED.length - 1 ? "Start over" : "Next update"}
            </Button>
          </PanelRow>
          <PanelRow label="Courier line">
            <SegmentedControl
              size="sm"
              aria-label="Courier line"
              value={line}
              onValueChange={(v) => {
                lineRef.current = v;
                setLine(v);
              }}
              options={[
                { value: "ok", label: "Answers" },
                { value: "down", label: "Unreachable" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Callbacks">
            <span className="truncate font-mono text-xs text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
