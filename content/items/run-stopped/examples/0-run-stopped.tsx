"use client";

import { useEffect, useRef, useState } from "react";
import { RunError, RunStopped, type RunErrorKind, type StopReason } from "@/components/ui/some-uiux/run-stopped/run-stopped";
import { ChatMessage } from "@/components/ui/some-uiux/chat-thread/chat-thread";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Run Stopped";
export const flush = true;

const PARTIAL =
  "I checked the three services that call the billing API. The invoice worker retries without a backoff, so a single slow response turns into a burst of duplicate calls. The webhook handler";
const FULL = `${PARTIAL} acknowledges events before it writes them, so a crash loses them. The admin console is fine. I'd fix the worker first: add a jittered backoff and an idempotency key.`;

type Mode = StopReason | RunErrorKind | "done" | "retrying";

export default function RunStoppedExample() {
  const [mode, setMode] = useState<Mode>("user");
  const [retryAt, setRetryAt] = useState<number>();
  const [steps, setSteps] = useState(25);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);

  const retry = () => {
    clearTimeout(t.current);
    setMode("retrying");
    t.current = setTimeout(() => setMode("done"), 1600);
  };
  const pick = (m: Mode) => {
    clearTimeout(t.current);
    setMode(m);
    if (m === "rate-limit") {
      // The limit lifts in 20s: retry then on our own, unless Retry now comes first.
      setRetryAt(Date.now() + 20000);
      t.current = setTimeout(retry, 20000);
    }
  };
  const isStop = ["user", "length", "steps", "timeout", "policy", "context"].includes(mode);
  const isError = ["rate-limit", "overloaded", "network", "server", "auth"].includes(mode);

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-4 rounded-2xl border bg-card p-4">
        <ChatMessage role="user">Why are we double-charging some customers?</ChatMessage>
        <ChatMessage role="assistant" bubble={false}>
          {mode === "done" ? FULL : isError || mode === "retrying" ? "Looking at the services that call the billing API…" : PARTIAL}
        </ChatMessage>
        {isStop && (
          <RunStopped
            reason={mode as StopReason}
            tokens={mode === "context" ? undefined : mode === "length" ? 4096 : 212}
            steps={mode === "steps" ? steps : undefined}
            maxSteps={mode === "steps" ? steps : undefined}
            elapsedMs={mode === "timeout" ? 600000 : 41000}
            onContinue={retry}
            onRegenerate={retry}
            onRaiseLimit={() => {
              setSteps((s) => s + 25);
              retry();
            }}
            raiseLabel={mode === "steps" ? "Allow 25 more steps" : undefined}
            onEdit={() => pick("done")}
            onNewChat={() => pick("done")}
            onDiscard={() => pick("done")}
          />
        )}
        {(isError || mode === "retrying") && (
          <RunError
            kind={isError ? (mode as RunErrorKind) : "overloaded"}
            retrying={mode === "retrying"}
            retryAt={mode === "rate-limit" ? retryAt : undefined}
            attempt={mode === "overloaded" ? 3 : undefined}
            maxAttempts={mode === "overloaded" ? 3 : undefined}
            requestId={mode === "server" || mode === "overloaded" ? "req_01JF8Q2M7XK4C9T3" : undefined}
            onRetry={mode === "auth" ? undefined : retry}
            onSwitchModel={mode === "overloaded" || mode === "rate-limit" ? retry : undefined}
            switchLabel="Use Model B"
            onFix={mode === "auth" ? () => pick("done") : undefined}
            onDismiss={() => pick("done")}
          />
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stopped">
            <SegmentedControl
              size="sm"
              aria-label="Stop reason"
              value={isStop ? mode : ""}
              onValueChange={(v) => pick(v as Mode)}
              options={[
                { value: "user", label: "You" },
                { value: "length", label: "Length" },
                { value: "steps", label: "Steps" },
                { value: "timeout", label: "Timeout" },
                { value: "policy", label: "Policy" },
                { value: "context", label: "Context" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Failed">
            <SegmentedControl
              size="sm"
              aria-label="Error"
              value={isError ? mode : ""}
              onValueChange={(v) => pick(v as Mode)}
              options={[
                { value: "rate-limit", label: "Rate limit" },
                { value: "overloaded", label: "Overloaded" },
                { value: "network", label: "Network" },
                { value: "server", label: "Server" },
                { value: "auth", label: "Key" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
