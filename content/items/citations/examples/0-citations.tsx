"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Citations, type CitationSource } from "@/components/ui/some-uiux/citations/citations";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Citations";

const SOURCES: CitationSource[] = [
  {
    id: "incident",
    title: "Incident report: delayed run events",
    url: "https://status.relaybox.example/incidents/3127",
    quote: "Between 09:12 and 09:41 run events were delayed by up to six minutes. No events were lost.",
  },
  {
    id: "retries",
    title: "Webhooks: retries",
    url: "https://docs.relaybox.example/webhooks#retries",
    quote: "A failed delivery is retried up to 8 times over 24 hours, with a growing wait between attempts.",
    match: "retried up to 8 times over 24 hours",
  },
  {
    id: "runbook",
    title: "Delivery runbook",
    file: "delivery-runbook.pdf",
    page: 4,
    quote: "Delivery is at-least-once. Handlers should use the event id to skip an event they have already seen.",
    match: "event id",
  },
];

const ANSWER = `Run events reached dashboards up to six minutes late on Monday, and none were lost [1]. The delay came from the retry queue, which was draining a backlog of failed deliveries [2, 3].

Failed deliveries are retried up to 8 times over 24 hours, so a customer endpoint that was down briefly sees every event once it is back [2]. Duplicates are expected under at-least-once delivery, so key your handler on the event id [3].`;

// Words keep the whitespace that follows them, so joining a prefix gives back the answer as typed so far.
const WORDS = ANSWER.match(/\S+\s*/g) ?? [];

export default function Example() {
  const [shown, setShown] = useState(WORDS.length);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const stream = useCallback(() => {
    clearInterval(timer.current);
    let n = 0;
    setShown(0);
    timer.current = setInterval(() => {
      n++;
      setShown(n);
      if (n >= WORDS.length) clearInterval(timer.current);
    }, 55);
  }, []);
  useEffect(() => () => clearInterval(timer.current), []);
  const streaming = shown < WORDS.length;
  const text = WORDS.slice(0, shown).join("");

  return (
    <>
      <div className="mx-auto min-h-[30rem] w-full max-w-2xl px-1 py-8 sm:min-h-[27rem] sm:px-4">
        <Citations text={text} sources={SOURCES} status={streaming ? "streaming" : "done"} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={stream}>
            Stream it
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
