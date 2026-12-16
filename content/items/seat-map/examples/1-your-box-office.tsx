"use client";

import { useRef, useState } from "react";
import { SeatMap, type Seat, type SeatTier, type SeatVenue } from "@/components/ui/some-uiux/seat-map/seat-map";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your box office";

/** A small lecture room laid out from your own plan: straight rows facing a lectern, two prices, one wheelchair bay. */
function lectureRoom(): SeatVenue {
  const seats: Seat[] = [];
  const taken = new Set(["c-3", "c-4", "d-7", "a-5", "e-1", "e-2"]);
  "abcde".split("").forEach((r, ri) => {
    for (let n = 1; n <= 9; n++) {
      const id = `${r}-${n}`;
      seats.push({
        id,
        section: n <= 4 ? "left" : "right",
        row: ri + 1,
        number: n,
        x: (n - 5) * 34 + (n > 4 ? 10 : -10),
        y: -40 + ri * 36,
        angle: 0,
        tier: ri < 2 ? "front" : "back",
        status: taken.has(id) ? "sold" : id === "b-6" ? "held" : "available",
        access: id === "e-9" ? "wheelchair" : undefined,
        note: n === 4 || n === 5 ? "Aisle seat" : undefined,
      });
    }
  });
  return {
    extent: 200,
    stage: { path: "M-90 -150h180v40h-180Z", label: "Lectern", labelX: 0, labelY: -126 },
    sections: [
      { id: "left", name: "Left block", labelX: -120, labelY: 150 },
      { id: "right", name: "Right block", labelX: 120, labelY: 150 },
    ],
    seats,
  };
}
const VENUE = lectureRoom();
const TIERS: SeatTier[] = [
  { id: "front", name: "Front rows with a very long tier name", price: 3500, color: "var(--chart-5, oklch(0.62 0.19 20))" },
  { id: "back", name: "Back rows", price: 2200, color: "var(--chart-2, oklch(0.62 0 0))" },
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

export default function YourBoxOfficeExample() {
  const [result, setResult] = useState("taken");
  const resultRef = useRef(result);
  const [log, setLog] = useState("No picks yet");
  return (
    <>
      <SeatMap
        className="mx-auto"
        event={{ name: "Evening lecture: How bridges carry wind", date: "Tue 17 Feb, 6:30 pm", venue: "Engineering building, room 2.04" }}
        venue={VENUE}
        tiers={TIERS}
        maxSeats={3}
        fee={0}
        currency="GBP"
        locale="en-GB"
        holdMinutes={1}
        defaultSelected={[]}
        onSelectionChange={(s) => setLog(`onSelectionChange: ${s.map((x) => x.id).join(", ") || "none"}`)}
        onHold={async (s, signal) => {
          await later(800, signal);
          if (resultRef.current === "taken") throw new Error(`Seat ${s[0]?.id.toUpperCase()} was just booked by someone else. Pick another and try again.`);
        }}
        onRelease={(s, reason) => setLog(`onRelease: ${reason}, ${s.length} seats`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reservation">
            <SegmentedControl
              size="sm"
              aria-label="Reservation"
              value={result}
              onValueChange={(v) => {
                resultRef.current = v;
                setResult(v);
              }}
              options={[
                { value: "ok", label: "Goes through" },
                { value: "taken", label: "Seat taken" },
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
