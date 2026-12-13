"use client";

import { RunError, RunStopped, type RunErrorProps, type RunStoppedProps } from "@/components/ui/some-uiux/run-stopped/run-stopped";

export const title = "Every reason and error";

const noop = () => {};

const STOPS: RunStoppedProps[] = [
  { reason: "user", tokens: 212, onContinue: noop, onRegenerate: noop, onDiscard: noop },
  { reason: "length", tokens: 4096, onContinue: noop, onRaiseLimit: noop },
  { reason: "steps", steps: 25, maxSteps: 25, elapsedMs: 134000, onContinue: noop, onRaiseLimit: noop, raiseLabel: "Allow 25 more steps" },
  { reason: "timeout", elapsedMs: 600000, onContinue: noop, onRegenerate: noop },
  { reason: "policy", onEdit: noop, onRegenerate: noop },
  { reason: "context", elapsedMs: 52000, onNewChat: noop },
];

const ERRORS: RunErrorProps[] = [
  { kind: "rate-limit", onRetry: noop, onSwitchModel: noop, switchLabel: "Use Model B" },
  { kind: "overloaded", attempt: 3, maxAttempts: 3, onRetry: noop, requestId: "req_01JF8Q2M7XK4C9T3" },
  { kind: "network", onRetry: noop },
  { kind: "server", onRetry: noop, requestId: "req_01JF8Q4D2ZB8W1H6" },
  { kind: "auth", onFix: noop, onDismiss: noop },
  { kind: "overloaded", retrying: true, attempt: 2, maxAttempts: 3 },
];

export default function EveryReasonExample() {
  return (
    <div className="mx-auto grid w-full max-w-[880px] gap-8 md:grid-cols-2">
      <div className="flex flex-col gap-5">
        {STOPS.map((p) => (
          <RunStopped key={p.reason} {...p} />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {ERRORS.map((p, i) => (
          <RunError key={`${p.kind}-${i}`} {...p} />
        ))}
      </div>
    </div>
  );
}
