"use client";

import { useEffect, useRef, useState } from "react";
import { Hammer, Headset, Plane } from "lucide-react";
import { CatchUp, type CatchUpItem } from "@/components/ui/some-uiux/catch-up/catch-up";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own digest";

const sources = {
  builds: { label: "Builds", unit: "runs", icon: <Hammer /> },
  desk: { label: "Help desk", unit: "tickets", icon: <Headset /> },
  travel: { label: "Travel", unit: "bookings", icon: <Plane /> },
};

const counts = {
  today: { builds: 48, desk: 17, travel: 3 },
  week: { builds: 311, desk: 96, travel: 9 },
};

const ITEMS: CatchUpItem[] = [
  { id: "flaky-test", section: "action", source: "builds", text: "The checkout test failed four nights in a row and Priya assigned the fix to you.", context: "nightly #1184", when: "06:02", people: [{ name: "Priya Anand" }] },
  { id: "refund-limit", section: "decided", source: "desk", text: "Agents can now refund up to $80 without asking a lead first.", context: "Policy update", when: "Tue 15:40", people: [{ name: "Marco Steiner" }, { name: "June Park" }] },
  { id: "lisbon", section: "noted", source: "travel", text: "Your Lisbon trip moved to the 7:15 flight, and the hotel kept the booking.", context: "Trip to Lisbon", when: "Tue 09:30" },
  { id: "longest", section: "noted", source: "desk", text: "A customer in the north region wrote the longest ticket of the quarter, nine paragraphs about a lost parcel that turned up in the neighbour's shed after all, and closed it with a thank-you.", context: "Ticket 55120, a very long thread name that has to truncate", when: "Mon 11:05", people: [{ name: "Ada Nwosu" }, { name: "Elif Kaya" }, { name: "Hugo Brandt" }, { name: "Mia Laurent" }] },
];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

export default function CatchUpOwnDigest() {
  const [next, setNext] = useState("fail");
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);
  const [log, setLog] = useState("Nothing yet.");
  return (
    <>
      <CatchUp
        className="mx-auto"
        title="Good morning"
        model={{ name: "Kestrel K2 Mini" }}
        sources={sources}
        counts={counts}
        ranges={[
          { value: "today", label: "Today", since: "midnight", action: "Summarize today" },
          { value: "week", label: "This week", since: "Monday", action: "Summarize this week" },
        ]}
        defaultRange="today"
        generate={async (range, signal) => {
          await wait(1400, signal);
          const outcome = nextRef.current;
          if (outcome === "fail") {
            setNext("ok");
            throw new Error("The help desk connector timed out. Try again in a minute.");
          }
          if (outcome === "empty") return [];
          return range === "today" ? ITEMS.slice(0, 3) : ITEMS;
        }}
        onOpen={(item) => setLog(`onOpen: ${item.id}`)}
        onMarkRead={(ids) => setLog(`onMarkRead: ${ids.join(", ")}`)}
        onRangeChange={(range) => setLog(`onRangeChange: ${range}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next run">
            <SegmentedControl
              aria-label="Next run"
              size="sm"
              value={next}
              onValueChange={setNext}
              options={[
                { value: "fail", label: "Fails once" },
                { value: "ok", label: "Succeeds" },
                { value: "empty", label: "Nothing new" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
