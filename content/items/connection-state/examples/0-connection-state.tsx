"use client";

import { useEffect, useRef, useState } from "react";
import { ConnectionState, backoffDelay, useBrowserOnline, type ConnectionStatus } from "@/components/ui/some-uiux/connection-state/connection-state";
import { ChatMessage } from "@/components/ui/some-uiux/chat-thread/chat-thread";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Connection State";
export const flush = true;

const MAX = 4;

// Read the clock only from event handlers and timers.
const clock = () => Date.now();

export default function ConnectionStateExample() {
  const [status, setStatus] = useState<ConnectionStatus>("online");
  const [attempt, setAttempt] = useState(1);
  const [retryAt, setRetryAt] = useState<number>();
  const [held, setHeld] = useState<string[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const [follow, setFollow] = useState(false);
  const browserOnline = useBrowserOnline();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const failsLeft = useRef(0);
  const composer = useRef<HTMLDivElement>(null);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const after = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // One reconnect attempt: wait out the backoff, then fail (and back off further) or come back.
  const schedule = (n: number) => {
    const wait = backoffDelay(n, 1500);
    setAttempt(n);
    setRetryAt(clock() + wait);
    setStatus("reconnecting");
    after(wait, () => attemptNow(n));
  };
  const attemptNow = (n: number) => {
    clear();
    if (failsLeft.current > 0 && n < MAX) {
      failsLeft.current -= 1;
      schedule(n + 1);
      return;
    }
    setStatus("restored");
  };

  const goOffline = () => {
    clear();
    failsLeft.current = 1;
    setStatus("offline");
    after(1800, () => schedule(1));
  };

  // With "Follow this browser" on, the banner reacts to the real online / offline events (try your OS's network toggle).
  useEffect(() => {
    if (!follow) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus((s) => (browserOnline ? (s === "offline" ? "restored" : s) : "offline"));
  }, [follow, browserOnline]);

  // Held messages go out once the connection is back.
  useEffect(() => {
    if (status !== "restored" || !held.length) return;
    const t = setTimeout(() => {
      setSent((s) => [...s, ...held]);
      setHeld([]);
    }, 900);
    return () => clearTimeout(t);
  }, [status, held]);

  const down = status === "offline" || status === "reconnecting";

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-4 rounded-2xl border bg-card p-4">
        <ConnectionState
          status={status}
          attempt={attempt}
          maxAttempts={MAX}
          retryAt={status === "reconnecting" ? retryAt : undefined}
          pending={held.length}
          detail="Provider A is answering slowly. Replies may take a minute."
          statusHref="/docs/connection-state"
          onRetry={() => attemptNow(attempt)}
          onDismiss={() => setStatus("online")}
          onSettled={() => setStatus("online")}
          returnFocus={() => composer.current?.querySelector("textarea")}
        />
        <div className="flex flex-col gap-4">
          <ChatMessage role="user">Summarise yesterday&apos;s failed eval runs.</ChatMessage>
          <ChatMessage role="assistant" bubble={false}>
            Six runs failed, all on the retrieval suite. Five timed out fetching the same index shard; one hit a schema change in the grader. Re-running with the shard pinned should clear the first five.
          </ChatMessage>
          {sent.map((t, i) => (
            <ChatMessage key={`${t}-${i}`} role="user">
              {t}
            </ChatMessage>
          ))}
          {held.map((t, i) => (
            <ChatMessage key={`held-${t}-${i}`} role="user" time="Waiting to send" className="opacity-60">
              {t}
            </ChatMessage>
          ))}
        </div>
        <div ref={composer}>
          <ChatComposer
            frame={false}
            footer={false}
            attachMenu={false}
            modeMenu={false}
            placeholder={down ? "Write now, it sends when you're back…" : "Ask about the runs…"}
            onSubmit={(m) => (down ? setHeld((h) => [...h, m.text]) : setSent((s) => [...s, m.text]))}
          />
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={down || follow} onClick={goOffline}>
            Go offline
          </Button>
          <Button size="sm" variant="secondary" disabled={down || status === "degraded"} onClick={() => (clear(), setStatus("degraded"))}>
            Slow provider
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={status === "online"}
            onClick={() => {
              clear();
              // Back online at once: whatever was held goes out now.
              setSent((s) => [...s, ...held]);
              setHeld([]);
              setStatus("online");
            }}
          >
            Reset
          </Button>
        </div>
        <PanelControls>
          <PanelRow label="Follow this browser">
            <Switch aria-label="Follow this browser's connection" checked={follow} onCheckedChange={setFollow} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
