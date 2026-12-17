"use client";

import { useState } from "react";
import { CodeMagicMove, type CodeStep } from "@/components/ui/some-uiux/code-magic-move/code-magic-move";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Synced with prose";
export const flush = true;

const RELEASES: CodeStep[] = [
  {
    title: "v1: one queue",
    filename: "worker.yaml",
    code: `queue: thumbnails
concurrency: 2
timeout: 30s`,
  },
  {
    title: "v2: retries",
    filename: "worker.yaml",
    code: `queue: thumbnails
concurrency: 2
timeout: 30s
retry:
  attempts: 3
  backoff: 5s`,
  },
  {
    title: "v3: two queues",
    filename: "worker.yaml",
    code: `queues:
  - name: thumbnails
    concurrency: 4
  - name: previews
    concurrency: 1
timeout: 45s
retry:
  attempts: 3
  backoff: 5s`,
  },
];

const NOTES = ["The first release ran a single queue with a fixed timeout.", "Failed jobs now retry three times, five seconds apart.", "Previews got their own queue so thumbnails never wait behind them."];

/** value and onValueChange keep a list of release notes beside the code in step. */
export default function SyncedExample() {
  const [step, setStep] = useState(0);
  return (
    <div className="mx-auto grid w-full max-w-[820px] gap-4 px-4 py-10 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:py-14">
      <ol className="grid content-start gap-1">
        {RELEASES.map((r, i) => (
          <li key={r.title}>
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "w-full cursor-pointer rounded-[10px] px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                i === step ? "bg-muted text-foreground" : "text-muted-foreground [@media(hover:hover)]:hover:bg-muted/60",
              )}
            >
              <span className="block text-[13px] font-medium">{r.title}</span>
              <span className="mt-0.5 block text-[12.5px] text-muted-foreground">{NOTES[i]}</span>
            </button>
          </li>
        ))}
      </ol>
      <CodeMagicMove steps={RELEASES} language="yaml" value={step} onValueChange={setStep} autoPlay={false} label="Worker config by release" />
    </div>
  );
}
