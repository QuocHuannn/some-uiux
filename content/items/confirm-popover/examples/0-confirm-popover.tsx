"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Confirm Popover";

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];
const PHRASE = [
  { value: "on", label: "Type the name" },
  { value: "off", label: "Off" },
];
const PROGRESS = [
  { value: "steps", label: "Reported" },
  { value: "sweep", label: "Unknown" },
];

const Trash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3.25h3V4.5M4.5 4.5l.55 8.1c.04.5.45.9.95.9h4c.5 0 .91-.4.95-.9l.55-8.1M6.75 7v4M9.25 7v4" />
  </svg>
);
const Eraser = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.5 2.75 13.25 6.5 7.5 12.25H4.25L2.75 10.75a1 1 0 0 1 0-1.4zM6 6.25 9.75 10M7.5 12.25h5.75" />
  </svg>
);
const Table = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="1.5" />
    <path d="M2.25 6.25h11.5M2.25 9.75h11.5M6.25 6.25v7" />
  </svg>
);

/** A request that takes `ms` and stops if the component goes away. */
const wait = (ms: number, signal: AbortSignal) => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = window.setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    window.clearTimeout(t);
    reject(new Error("aborted"));
  });
  return promise;
};

const STATS = [
  { label: "Prompts", value: "4,860" },
  { label: "Graded runs", value: "312" },
  { label: "Last run", value: "Today" },
];

export default function ConfirmPopoverExample() {
  const [outcome, setOutcome] = useState("ok");
  const [phrase, setPhrase] = useState("on");
  const [progress, setProgress] = useState("steps");
  const [log, setLog] = useState("Dataset is intact");
  const [wiped, setWiped] = useState(false);
  const [gone, setGone] = useState(false);

  return (
    <>
      <div className="mx-auto flex min-h-[380px] w-full max-w-md flex-col justify-center gap-3 p-4 sm:p-6">
        <article aria-labelledby="cp-ds" className="overflow-hidden rounded-[16px] bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]">
          <header className="flex items-center gap-2.5 px-4 pt-4">
            <span className="grid size-8 flex-none place-items-center rounded-[9px] bg-muted text-muted-foreground">
              <Table />
            </span>
            <div className="min-w-0">
              <h3 id="cp-ds" className={gone ? "truncate text-[14px] font-semibold text-muted-foreground line-through" : "truncate text-[14px] font-semibold"}>
                support-replies-v3
              </h3>
              <p className="truncate text-[12px] text-muted-foreground">Evaluation dataset · updated by Rui Matsuda</p>
            </div>
          </header>
          <dl className="mt-3 grid grid-cols-3 gap-px border-y border-border bg-border">
            {STATS.map((s) => (
              <div key={s.label} className="bg-card px-4 py-2.5">
                <dt className="text-[11.5px] text-muted-foreground">{s.label}</dt>
                <dd className="text-[14px] font-medium tabular-nums">{s.label === "Graded runs" && wiped ? "0" : s.value}</dd>
              </div>
            ))}
          </dl>
          <footer className="flex flex-wrap items-center justify-end gap-2 px-4 py-3">
            <ConfirmPopover
              tone="neutral"
              size="sm"
              icon={<Eraser />}
              align="end"
              disabled={wiped || gone}
              title="Clear the 312 graded runs?"
              description="Scores and reviewer notes go; the prompts stay, so you can grade again from scratch."
              confirmLabel="Clear runs"
              pendingLabel="Clearing"
              doneLabel="Cleared"
              onConfirm={async ({ signal }) => {
                setLog("Clearing graded runs…");
                await wait(900, signal);
                if (outcome === "fail") throw new Error("The grader is writing results right now. Wait for it to finish.");
              }}
              onCancel={() => setLog("Runs left as they were")}
              onError={() => setLog("Clearing failed, nothing was removed")}
              onPhaseChange={(ph) => ph === "done" && setLog("Graded runs cleared")}
              onDone={() => setWiped(true)}
            >
              Clear runs
            </ConfirmPopover>
            <ConfirmPopover
              size="sm"
              icon={<Trash />}
              align="end"
              disabled={gone}
              title="Delete support-replies-v3?"
              description="All 4,860 prompts, every graded run and the sharing settings disappear for good."
              confirmText={phrase === "on" ? "support-replies-v3" : undefined}
              confirmLabel="Delete dataset"
              errorTitle="The dataset is still here"
              onConfirm={async ({ setProgress: report, signal }) => {
                setLog("Deleting dataset…");
                if (progress === "steps") {
                  for (let i = 1; i <= 5; i++) {
                    await wait(320, signal);
                    if (outcome === "fail" && i === 3) throw new Error("A scheduled evaluation is using it. Pause the schedule first.");
                    report(i / 5);
                  }
                } else {
                  await wait(1600, signal);
                  if (outcome === "fail") throw new Error("A scheduled evaluation is using it. Pause the schedule first.");
                }
              }}
              onCancel={() => setLog("Dataset kept")}
              onError={() => setLog("Delete failed, the dataset is untouched")}
              onPhaseChange={(ph) => ph === "done" && setLog("Dataset deleted")}
              onDone={() => setGone(true)}
            >
              Delete
            </ConfirmPopover>
          </footer>
        </article>
        <div className="flex items-center justify-between gap-3 px-1 text-[12.5px] text-muted-foreground">
          <span aria-live="polite">{log}</span>
          {(wiped || gone) && (
            <button
              type="button"
              className="rounded-[5px] px-0.5 text-foreground underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              onClick={() => {
                setWiped(false);
                setGone(false);
                setLog("Dataset restored for the demo");
              }}
            >
              Reset demo
            </button>
          )}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next request">
            <SegmentedControl aria-label="Next request" size="sm" value={outcome} onValueChange={setOutcome} options={OUTCOMES} />
          </PanelRow>
          <PanelRow label="Delete asks to">
            <SegmentedControl aria-label="Delete asks to" size="sm" value={phrase} onValueChange={setPhrase} options={PHRASE} />
          </PanelRow>
          <PanelRow label="Progress">
            <SegmentedControl aria-label="Progress" size="sm" value={progress} onValueChange={setProgress} options={PROGRESS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
