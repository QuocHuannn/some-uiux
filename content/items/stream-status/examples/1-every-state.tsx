"use client";

import { StreamStatus, type StreamStatusProps } from "@/components/ui/some-uiux/stream-status/stream-status";

export const title = "Every state";

const noop = () => {};

const STATES: { label: string; props: StreamStatusProps }[] = [
  { label: "streaming", props: { status: "streaming", tokens: 312, onStop: noop } },
  { label: "stopped", props: { status: "stopped", tokens: 312, detail: "Stopped by you", onContinue: noop, onDiscard: noop } },
  { label: "length", props: { status: "length", tokens: 4096, onContinue: noop } },
  { label: "dropped", props: { status: "dropped", onReconnect: noop } },
  { label: "reconnecting", props: { status: "reconnecting", attempt: 2, maxAttempts: 5 } },
  { label: "resumed", props: { status: "resumed", resumedTokens: 128 } },
  { label: "error", props: { status: "error", title: "The reply failed", detail: "The model returned an error (overloaded). Nothing was charged.", onRetry: noop } },
];

export default function EveryStateExample() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col divide-y divide-border">
      {STATES.map((s) => (
        <div key={s.label} className="grid gap-1 py-3 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center sm:gap-4">
          <span className="font-mono text-[11.5px] text-muted-foreground">{s.label}</span>
          <StreamStatus {...s.props} />
        </div>
      ))}
    </div>
  );
}
