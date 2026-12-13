"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ArtifactCanvas, ArtifactCard, ArtifactSplit, type Artifact, type ArtifactTab } from "@/components/ui/some-uiux/artifact-canvas/artifact-canvas";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Artifact Canvas";

const RETRY_V1 = `export async function retry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
    }
  }
  throw last;
}`;

const RETRY_V2 = `export async function retry<T>(fn: () => Promise<T>, attempts = 5): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      // Wait 250ms, 500ms, 1s, 2s ... before the next try.
      await sleep(250 * 2 ** i);
    }
  }
  throw last;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));`;

const RETRY_V3 = `export interface RetryOptions {
  attempts?: number;
  /** Longest wait between tries, in ms. */
  maxDelay?: number;
  signal?: AbortSignal;
}

export async function retry<T>(fn: () => Promise<T>, { attempts = 5, maxDelay = 8000, signal }: RetryOptions = {}): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (signal?.aborted) break;
      // Exponential backoff with full jitter, capped at maxDelay.
      const wait = Math.random() * Math.min(maxDelay, 250 * 2 ** i);
      await sleep(wait);
    }
  }
  throw last;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));`;

const PRICING_V1 = `# Pricing

Relaybox is free to start and paid when you need the agent screens.

## Free

The base components, chat pieces and page blocks. MIT licensed.

## Pro

Agent screens, templates and illustrations.`;

const PRICING_V2 = `# Pricing

Relaybox is free to start and paid when you need the agent screens.

## Free

- Base components, chat pieces and page blocks
- MIT licensed, copy it into your repo

## Pro

- Agent screens: monitors, fleets, approvals, evals
- Templates and illustrations
- One license, every update`;

const PRICING_V3 = `# Pricing

Start free. Pay once when you need the agent screens.

## Free

- Base components, chat pieces and page blocks
- **MIT licensed**: copy it into your repo, no key needed

## Pro

- Agent screens: monitors, fleets, approvals, evals
- Templates and illustrations
- One license, every update, no seat counts

## Questions

Ask about a team license at \`hello@example.com\`.`;

const RETRY: Artifact = {
  id: "retry",
  title: "Retry helper",
  kind: "code",
  language: "ts",
  filename: "lib/retry.ts",
  versions: [
    { id: "v1", content: RETRY_V1, summary: "Retry a call three times", time: "14:02" },
    { id: "v2", content: RETRY_V2, summary: "Wait longer after each failure", time: "14:05" },
    { id: "v3", content: RETRY_V3, summary: "Add jitter, a ceiling and an abort signal", time: "14:11" },
  ],
};

const PRICING: Artifact = {
  id: "pricing",
  title: "Pricing page copy",
  kind: "document",
  versions: [
    { id: "v1", content: PRICING_V1, summary: "First draft", time: "13:40" },
    { id: "v2", content: PRICING_V2, summary: "Bullets instead of sentences", time: "13:48" },
    { id: "v3", content: PRICING_V3, summary: "Shorter opening, one question line", time: "13:55" },
  ],
};

const ARTIFACTS: Record<string, Artifact> = { retry: RETRY, pricing: PRICING };

const bubble = "ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2.5";

export default function Example() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<{ id: string; tab: ArtifactTab }>({ id: "retry", tab: "view" });
  const [applied, setApplied] = useState<Record<string, string | undefined>>({ retry: "v2" });
  const artifact = ARTIFACTS[shown.id]!;

  const show = (id: string, tab: ArtifactTab = "view") => {
    setShown({ id, tab });
    setOpen(true);
  };

  const chat = (
    <div className="flex flex-col gap-4 p-4 text-[13.5px] leading-relaxed">
      <div className={bubble}>Write a retry helper for our sync requests. They fail on 429s.</div>
      <div className="flex max-w-[92%] flex-col gap-2.5">
        <p className="m-0">I wrote one that waits longer after each failure and gives up after five tries. I added jitter and a ceiling in the last version so clients do not retry in step.</p>
        <ArtifactCard artifact={RETRY} active={open && shown.id === "retry"} onOpen={() => show("retry")} />
      </div>
      <div className={bubble}>Thanks. Can you also tighten the pricing page copy?</div>
      <div className="flex max-w-[92%] flex-col gap-2.5">
        <p className="m-0">Done. The opening is one line now and the Pro list reads as a list.</p>
        <ArtifactCard artifact={PRICING} active={open && shown.id === "pricing"} onOpen={() => show("pricing")} />
      </div>
    </div>
  );

  return (
    <>
      <div className="h-[var(--su-demo-h,560px)] overflow-hidden rounded-xl border bg-background">
        <ArtifactSplit
          chat={chat}
          open={open}
          onOpenChange={setOpen}
          canvas={
            <ArtifactCanvas
              key={`${shown.id}:${shown.tab}`}
              artifact={artifact}
              defaultTab={shown.tab}
              applied={applied[artifact.id]}
              onApply={(v) => setApplied((a) => ({ ...a, [artifact.id]: v.id }))}
              onClose={() => setOpen(false)}
            />
          }
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <code className="min-w-0 truncate text-muted-foreground">Open an artifact, pick a version, look at Changes, then Apply.</code>
          <Button variant="secondary" size="sm" onClick={() => show("retry", "changes")}>
            Open canvas
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
