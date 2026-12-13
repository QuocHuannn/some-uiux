"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageTiming } from "@/components/ui/some-uiux/message-timing/message-timing";
import { MessageActions } from "@/components/ui/some-uiux/message-actions/message-actions";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Message Timing";
export const flush = true;

const REPLY =
  "Revenue grew 18% year on year, with most of it from annual plans. Churn held at 2.1% a month. The one number to watch is support load: tickets per customer rose for the second quarter in a row, mostly about the new billing page.";
const WORDS = REPLY.match(/\S+\s*/g) ?? [];
const FIRST_TOKEN = 640;

interface Run {
  startedAt: number;
  firstToken?: number;
  total?: number;
  shown: number;
  chunks: number;
}

export default function MessageTimingExample() {
  const [run, setRun] = useState<Run>({ startedAt: 0, firstToken: FIRST_TOKEN, total: 2410, shown: WORDS.length, chunks: 38 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const start = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const startedAt = Date.now();
    setRun({ startedAt, shown: 0, chunks: 0 });
    timers.current.push(
      setTimeout(() => {
        setRun((r) => ({ ...r, firstToken: Date.now() - startedAt }));
        const step = (i: number) => {
          setRun((r) => ({ ...r, shown: i, chunks: r.chunks + 1, total: i >= WORDS.length ? Date.now() - startedAt : undefined }));
          if (i < WORDS.length) timers.current.push(setTimeout(() => step(i + 1), 45 + ((i * 37) % 40)));
        };
        step(1);
      }, FIRST_TOKEN),
    );
  }, []);

  const streaming = run.total === undefined;
  const text = WORDS.slice(0, run.shown).join("");

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[600px] rounded-2xl border bg-card px-5 pt-4 pb-3">
        <p aria-busy={streaming || undefined} className="min-h-[72px] text-[14.5px] leading-6 text-foreground">
          {text || <span className="text-muted-foreground">Waiting for the first token…</span>}
        </p>
        <div className="mt-3 flex min-h-7 flex-wrap items-center justify-between gap-2">
          {streaming ? <span /> : <MessageActions text={REPLY} readAloud={false} />}
          <MessageTiming
            streaming={streaming}
            startedAt={run.startedAt}
            firstToken={run.firstToken}
            total={run.total}
            outputTokens={Math.round(run.shown * 1.35)}
            inputTokens={1204}
            chunks={run.chunks}
            model="Balanced"
            className="-mr-1"
          />
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={streaming} onClick={start}>
            Run again
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
