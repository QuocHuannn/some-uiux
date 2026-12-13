"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ToolCallCard, ToolCallGroup } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Tool Call Card";
export const flush = true;

const ACTORS: Actor[] = [
  { id: "web", type: "tool", label: "web_search" },
  { id: "fetch", type: "tool", label: "fetch_page" },
];

const QUESTION = "What do Northwind and Ledgerly charge per seat, and which fits a 40-person sales team?";
const ANSWER = "Northwind Team is $29 per seat, so about $1,044 a month for 40 seats after the 10% volume discount. I couldn't read Ledgerly's pricing page; retry the call or paste their prices and I'll compare.";
const WORKING = "Looking up both pricing pages…";
const ERROR = "403 Forbidden: the page blocks automated readers.";

/** The turn as it finished: three calls, the last one failed (2.6 s wall time). */
const T0 = 1_760_000_000_000;
const DONE: Span[] = [
  { id: "c1", from: "agent", to: "web", startedAt: T0, endedAt: T0 + 1200, outcome: "success", summary: "Searched the web for “CRM pricing per seat 2026”" },
  { id: "c2", from: "agent", to: "fetch", startedAt: T0 + 1300, endedAt: T0 + 2110, outcome: "success", summary: "Read northwind-crm.example/pricing" },
  { id: "c3", from: "agent", to: "fetch", startedAt: T0 + 2200, endedAt: T0 + 2620, outcome: "failure", summary: "Read ledgerly.example/pricing", input: { url: "https://ledgerly.example/pricing", format: "text" }, error: ERROR },
];

export default function ToolCallCardExample() {
  const [spans, setSpans] = useState<Span[]>(DONE);
  const [working, setWorking] = useState(false);
  const [oneLine, setOneLine] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);
  const at = (ms: number, fn: () => void) => void timers.current.push(setTimeout(fn, ms));

  const patch = (id: string, change: Partial<Span>) => setSpans((all) => all.map((s) => (s.id === id ? { ...s, ...change } : s)));

  /** Plays the turn from the start: each call runs for its real time, one after the other. */
  const replay = useCallback(() => {
    clear();
    const base = Date.now();
    const call = (i: number, from: number, to: number) => {
      const done = DONE[i];
      at(from, () => setSpans((all) => [...all, { ...done, startedAt: base + from, endedAt: undefined, outcome: undefined, error: undefined }]));
      at(to, () => patch(done.id, { startedAt: base + from, endedAt: base + to, outcome: done.outcome, error: done.error }));
    };
    setWorking(true);
    setSpans([]);
    call(0, 0, 1200);
    call(1, 1300, 2110);
    call(2, 2200, 2620);
    at(2700, () => setWorking(false));
  }, []);

  const retry = useCallback((span: Span) => {
    clear();
    const now = Date.now();
    patch(span.id, { startedAt: now, endedAt: undefined, outcome: undefined, error: undefined });
    at(700, () => patch(span.id, { endedAt: now + 700, outcome: "failure", error: ERROR }));
  }, []);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[672px] flex-col gap-4 px-4 py-6">
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-[14px] leading-6">{QUESTION}</p>
        {spans.length > 0 &&
          (oneLine ? (
            <div className="flex flex-col">
              {spans.map((s) => (
                <ToolCallCard key={s.id} span={s} actors={ACTORS} onRetry={retry} />
              ))}
            </div>
          ) : (
            <ToolCallGroup spans={spans} actors={ACTORS} onRetry={retry} />
          ))}
        <p className="text-[14px] leading-6">{working ? WORKING : ANSWER}</p>
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" aria-pressed={oneLine} icon={oneLine ? <Check /> : undefined} className={oneLine ? PRESSED : UNPRESSED} onClick={() => setOneLine((v) => !v)}>
            One line per call
          </Button>
          <Button variant="secondary" size="sm" onClick={replay}>
            Replay the turn
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
