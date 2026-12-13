"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StreamStatus, type StreamStatusValue } from "@/components/ui/some-uiux/stream-status/stream-status";
import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Stream Status";
export const flush = true;

const REPLY = `The quarter closed **4% above plan**. Three things drove it:

- Annual plans grew faster than monthly ones, so cash came in earlier.
- Support costs fell after the new help centre went live in August.
- Two large renewals moved from the next quarter into this one.

The last point flatters the number: without the early renewals the quarter lands **1% above plan**. I would report both figures, and plan the next quarter on the lower one.`;

const TOKENS = REPLY.match(/\s+|[^\s]{1,5}/g) ?? [];

export default function StreamStatusExample() {
  const [n, setN] = useState(0);
  const [status, setStatus] = useState<StreamStatusValue>("streaming");
  const [retryAt, setRetryAt] = useState<number>();
  const [attempt, setAttempt] = useState(1);
  const [resumed, setResumed] = useState(0);
  const tick = useRef<ReturnType<typeof setInterval>>(undefined);
  const later = useRef<ReturnType<typeof setTimeout>[]>([]);
  const count = useRef(0);

  const clearAll = () => {
    clearInterval(tick.current);
    later.current.forEach(clearTimeout);
    later.current = [];
  };
  const after = (ms: number, fn: () => void) => later.current.push(setTimeout(fn, ms));

  const stream = useCallback(() => {
    clearInterval(tick.current);
    setStatus("streaming");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      count.current = TOKENS.length;
      setN(TOKENS.length);
      setStatus("idle");
      return;
    }
    tick.current = setInterval(() => {
      if (document.hidden) return;
      count.current = Math.min(TOKENS.length, count.current + 1);
      setN(count.current);
      if (count.current >= TOKENS.length) {
        clearInterval(tick.current);
        setStatus("idle");
      }
    }, 70);
  }, []);

  useEffect(() => {
    // The reply starts streaming on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    stream();
    return () => {
      clearInterval(tick.current);
      later.current.forEach(clearTimeout);
    };
  }, [stream]);

  const restart = () => {
    clearAll();
    count.current = 0;
    setN(0);
    stream();
  };

  const drop = () => {
    clearAll();
    setStatus("dropped");
    after(1400, () => {
      setAttempt(1);
      setRetryAt(Date.now() + 3000);
      setStatus("reconnecting");
      after(3000, () => {
        // The server kept writing while we were away: pick up those tokens in one go.
        const gained = Math.min(18, TOKENS.length - count.current);
        count.current += gained;
        setN(count.current);
        setResumed(gained * 2);
        setStatus("resumed");
        after(1600, () => (count.current < TOKENS.length ? stream() : setStatus("idle")));
      });
    });
  };

  const live = status === "streaming";
  const text = TOKENS.slice(0, n).join("");

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[600px] rounded-2xl border bg-card px-5 pt-4 pb-3">
        <MarkdownStream text={text} streaming={live} caret={live} className="min-h-24" />
        <StreamStatus
          className="mt-3"
          status={status}
          tokens={n * 2}
          attempt={attempt}
          maxAttempts={5}
          retryAt={retryAt}
          resumedTokens={resumed}
          detail={status === "stopped" ? "Stopped by you" : status === "error" ? "The model took too long to answer. Nothing was charged for this reply." : undefined}
          title={status === "error" ? "The reply timed out" : undefined}
          onStop={() => {
            clearAll();
            setStatus("stopped");
          }}
          onContinue={stream}
          onDiscard={() => {
            clearAll();
            count.current = 0;
            setN(0);
            setStatus("idle");
          }}
          onReconnect={() => {
            clearAll();
            stream();
          }}
          onRetry={restart}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={!live} onClick={drop}>
            Drop the connection
          </Button>
          <Button size="sm" variant="secondary" disabled={!live} onClick={() => { clearAll(); setStatus("length"); }}>
            Hit the length limit
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { clearAll(); setStatus("error"); }}>
            Fail
          </Button>
          <Button size="sm" variant="secondary" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
