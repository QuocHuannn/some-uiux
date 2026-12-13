"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { RetrievalChunks, type RetrievalChunk } from "@/components/ui/some-uiux/retrieval-chunks/retrieval-chunks";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Retrieval Chunks";

const QUERY = "how many times are failed webhook deliveries retried";

const CHUNKS: RetrievalChunk[] = [
  { id: "a", source: "Webhooks guide", locator: "§ Retries", score: 0.91, text: "A failed delivery is retried up to 8 times over 24 hours, with a growing wait between attempts. After the last retry the event is marked failed and shows up in the dashboard.", href: "#retries" },
  { id: "b", source: "Delivery runbook.pdf", locator: "p. 4", score: 0.84, text: "Delivery is at-least-once. Handlers should use the event id to skip an event they have already seen, because a retried webhook can arrive after a newer one." },
  { id: "c", source: "Incident 3127 review", locator: "Timeline", score: 0.72, text: "Between 09:12 and 09:41 the retry queue drained a backlog of failed deliveries, so customer endpoints saw retried events up to six minutes late." },
  { id: "d", source: "Changelog", locator: "v4.2", score: 0.58, text: "Webhook retries now back off exponentially instead of every ten minutes, which spreads load after an outage." },
  { id: "e", source: "Billing FAQ", locator: "Q12", score: 0.41, text: "Failed card payments are retried three times over a week before the subscription is paused." },
  { id: "f", source: "Status page", locator: "Subscriptions", score: 0.33, text: "Subscribe to delivery incidents by email or with a webhook of your own." },
];

export default function Example() {
  const [threshold, setThreshold] = useState("0.5");
  const [count, setCount] = useState(CHUNKS.length);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const run = () => {
    clearInterval(timer.current);
    setCount(0);
    let n = 0;
    timer.current = setInterval(() => {
      n++;
      setCount(n);
      if (n >= CHUNKS.length) clearInterval(timer.current);
    }, 520);
  };
  // Results arrive in retrieval order, not ranked; the block ranks them.
  const arrived = [CHUNKS[2], CHUNKS[0], CHUNKS[4], CHUNKS[1], CHUNKS[5], CHUNKS[3]].slice(0, count) as RetrievalChunk[];
  return (
    <>
      {/* Holds the height of the finished list, so a new search does not make the page jump. */}
      <div className="mx-auto min-h-[42rem] w-full max-w-xl px-1 py-8 sm:min-h-[34.5rem] sm:px-0">
        <RetrievalChunks query={QUERY} chunks={arrived} status={count < CHUNKS.length ? "searching" : "done"} threshold={Number(threshold)} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Threshold">
            <SegmentedControl
              size="sm"
              aria-label="Threshold"
              value={threshold}
              onValueChange={setThreshold}
              options={[
                { value: "0.5", label: "0.50" },
                { value: "0.7", label: "0.70" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={run}>
            Run the search
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
