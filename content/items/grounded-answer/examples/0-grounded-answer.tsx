"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { GroundedAnswer, type GroundedSentence, type GroundedSource } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Grounded Answer";

const SOURCES: GroundedSource[] = [
  { id: "incident", title: "Incident report: delayed run events", url: "https://status.relaybox.example/incidents/3127", snippet: "Run events were delayed by up to six minutes. No events were lost." },
  { id: "community", title: "Duplicate webhook deliveries after a timeout", url: "https://community.relaybox.example/t/duplicate-deliveries/882", snippet: "Why a slow endpoint receives the same delivery again." },
  { id: "docs", title: "Webhooks: retries and ordering", url: "https://docs.relaybox.example/webhooks/retries", snippet: "How often a failed delivery is retried, and in what order events can arrive." },
];

const SENTENCES: GroundedSentence[] = [
  {
    id: "a",
    text: "The delay on Monday morning was on our side: run events reached dashboards up to six minutes late between 09:12 and 10:04 UTC, and none were lost.",
    cites: [{ source: "incident", quote: "Between 09:12 and 10:04 UTC run events reached dashboards up to six minutes late. No events were lost." }],
    paragraph: true,
  },
  { id: "b", text: "The duplicates you saw are a separate issue.", paragraph: true },
  {
    id: "c",
    text: "Your endpoint answers after about 12 seconds, so each delivery counts as failed and is sent again.",
    cites: [{ source: "community", quote: "If your endpoint takes longer than 10 seconds to answer, the delivery counts as failed and is sent again." }],
  },
  {
    id: "d",
    text: "Failed deliveries are retried up to 8 times over 24 hours, and they can arrive out of order, so use the event id to drop repeats.",
    cites: [{ source: "docs", quote: "A failed delivery is retried up to 8 times over 24 hours. Deliveries can arrive out of order; use the event id to drop repeats." }],
  },
  { id: "e", text: "Answering with 200 first and doing the work in a queue fixes both.", cites: [{ source: "community" }, { source: "docs" }] },
];

// Every word of every sentence, in order; a prefix of them is what has streamed so far.
const TOKENS = SENTENCES.flatMap((s, si) => (s.text.match(/\S+\s*/g) ?? []).map((w, wi) => ({ si, wi, w })));

function upTo(n: number): GroundedSentence[] {
  const out: GroundedSentence[] = [];
  for (const [i, s] of SENTENCES.entries()) {
    const words = TOKENS.slice(0, n).filter((t) => t.si === i).map((t) => t.w);
    if (!words.length) break;
    out.push({ ...s, text: words.join("").trimEnd() });
  }
  return out;
}

export default function Example() {
  const [shown, setShown] = useState(TOKENS.length);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  /** Tokens arrive a word at a time, or a whole sentence lands at once (its words still resolve in one after another). */
  const stream = useCallback((by: "token" | "sentence") => {
    clearInterval(timer.current);
    const ends = SENTENCES.map((_, i) => TOKENS.findLastIndex((t) => t.si === i) + 1);
    let n = 0;
    let k = 0;
    setShown(0);
    timer.current = setInterval(
      () => {
        n = by === "token" ? n + 1 : ends[k++]!;
        setShown(n);
        if (n >= TOKENS.length) clearInterval(timer.current);
      },
      by === "token" ? 60 : 650,
    );
  }, []);
  useEffect(() => () => clearInterval(timer.current), []);
  const streaming = shown < TOKENS.length;

  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-1 py-8 sm:px-4">
        <GroundedAnswer
          question="Why were our webhooks late and duplicated on Monday?"
          sentences={upTo(shown)}
          sources={SOURCES}
          status={streaming ? "streaming" : "done"}
          defaultOpen={{ sentence: "c", source: "community" }}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => stream("token")}>
            Stream tokens
          </Button>
          <Button variant="secondary" size="sm" onClick={() => stream("sentence")}>
            Stream whole sentences
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
