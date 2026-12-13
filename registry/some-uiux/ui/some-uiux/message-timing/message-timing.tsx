"use client";
/** @registry name="message-timing" type="ui" title="Message Timing" description="How long a reply took, as a quiet chip under it (2.41 s · 86 tok/s) that ticks live while streaming and opens a breakdown: time to first token, writing time, speed, tokens, chunks and model." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/message-timing.tsx and message-timing.aui.tsx @37792a4. */

import { useEffect, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Popover } from "@/components/ui/some-uiux/popover";
import { formatMs, timingSummary, tokensPerSecond, waitShare } from "./message-timing-utils";

export { formatMs, tokensPerSecond } from "./message-timing-utils";

export interface MessageTimingProps {
  /** Milliseconds from sending to the first token. */
  firstToken?: number;
  /** Milliseconds from sending to the last token. While streaming, leave it out and pass `startedAt`. */
  total?: number;
  outputTokens?: number;
  inputTokens?: number;
  /** How many chunks the stream arrived in. */
  chunks?: number;
  /** Which model answered, shown in the breakdown. */
  model?: string;
  /** The reply is still streaming: the chip ticks from `startedAt` and pulses. */
  streaming?: boolean;
  /** When the request was sent (epoch ms), for the live time while streaming. */
  startedAt?: number;
  /** Show tokens per second in the chip. Default true. */
  showSpeed?: boolean;
  side?: "top" | "bottom";
  /** Which edge of the chip the breakdown lines up with. Default "end" (the chip usually ends a row). */
  align?: "start" | "end";
  className?: string;
}

const Clock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 4.75V8l2.25 1.5" />
  </svg>
);

/** Milliseconds since `start`, ticking ten times a second while `on` (paused while the tab is hidden). */
function useElapsed(start: number | undefined, on: boolean): number | undefined {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    if (!on || start === undefined) return;
    const tick = () => !document.hidden && setNow(Date.now());
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [on, start]);
  return on && start !== undefined && now !== undefined ? Math.max(0, now - start) : undefined;
}

/**
 * How long a reply took: a quiet chip for the line of actions under a message. While streaming it ticks live; once
 * done it shows the total and the speed, and opens a breakdown with time to first token, writing time, tokens,
 * chunks and the model.
 */
export function MessageTiming({ firstToken, total: totalProp, outputTokens, inputTokens, chunks, model, streaming = false, startedAt, showSpeed = true, side = "top", align = "end", className }: MessageTimingProps) {
  const live = useElapsed(startedAt, streaming);
  const total = streaming ? (live ?? totalProp) : totalProp;
  const tps = streaming ? undefined : tokensPerSecond(outputTokens, total, firstToken);
  const share = waitShare(total, firstToken);
  const writing = total !== undefined && firstToken !== undefined ? Math.max(0, total - firstToken) : undefined;
  if (total === undefined && !streaming) return null;

  const rows: [string, string][] = [
    ["First token", formatMs(firstToken)],
    ["Writing", formatMs(writing)],
    ["Total", formatMs(total)],
    ...(tps ? ([["Speed", `${tps.toFixed(tps < 10 ? 1 : 0)} tok/s`]] as [string, string][]) : []),
    ...(outputTokens !== undefined ? ([["Output", `${outputTokens.toLocaleString("en-US")} tokens`]] as [string, string][]) : []),
    ...(inputTokens !== undefined ? ([["Input", `${inputTokens.toLocaleString("en-US")} tokens`]] as [string, string][]) : []),
    ...(chunks !== undefined ? ([["Chunks", chunks.toLocaleString("en-US")]] as [string, string][]) : []),
    ...(model ? ([["Model", model]] as [string, string][]) : []),
  ];

  return (
    <Popover
      side={side}
      align={align}
      aria-label="Response timing"
      className="w-64 p-3.5"
      trigger={
        <Button
          variant="ghost"
          size="xs"
          aria-label={timingSummary(total, tps, streaming)}
          icon={streaming ? <span className="mx-[3px] size-1.5 rounded-full bg-[color:var(--su-accent,var(--primary))] motion-safe:animate-pulse" /> : <Clock />}
          className={cn("font-mono text-[11.5px] font-normal tabular-nums aria-expanded:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] aria-expanded:text-foreground", className)}
        >
          {formatMs(total)}
          {showSpeed && tps ? <span className="text-muted-foreground"> · {Math.round(tps)} tok/s</span> : null}
        </Button>
      }
    >
      <p className="text-[12.5px] font-semibold text-foreground">{streaming ? "Generating…" : "Response timing"}</p>
      {firstToken !== undefined && total !== undefined && (
        <div className="mt-3">
          <div aria-hidden="true" className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
            <span className="h-full rounded-full bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]" style={{ width: `${Math.max(4, share * 100)}%` }} />
            <span className={cn("h-full flex-1 rounded-full bg-[color:var(--su-accent,var(--primary))]", streaming && "motion-safe:animate-pulse")} />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]" />
              Waiting
            </span>
            <span className="flex items-center gap-1">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[color:var(--su-accent,var(--primary))]" />
              Writing
            </span>
          </div>
        </div>
      )}
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[12.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="truncate text-right font-mono text-[12px] text-foreground tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </Popover>
  );
}

export default MessageTiming;
