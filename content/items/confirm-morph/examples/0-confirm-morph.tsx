"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ConfirmMorph, type ConfirmMorphMode } from "@/components/ui/some-uiux/confirm-morph/confirm-morph";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Confirm Morph";

const MODES = [
  { value: "press", label: "Press" },
  { value: "countdown", label: "Countdown" },
];
const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

const Trash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4.25 4.25l.6 8.5a1 1 0 0 0 1 .93h4.3a1 1 0 0 0 1-.93l.6-8.5" />
  </svg>
);
const Folder = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none text-muted-foreground">
    <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.6l1.4 1.5h5a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z" />
  </svg>
);

/** A request that takes a moment and fails when the demo says so. */
const request = (fails: boolean, ms = 1100) => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  window.setTimeout(() => (fails ? reject(new Error("offline")) : resolve()), ms);
  return promise;
};

export default function ConfirmMorphExample() {
  const [mode, setMode] = useState<ConfirmMorphMode>("press");
  const [outcome, setOutcome] = useState("ok");
  const [deleted, setDeleted] = useState(false);
  return (
    <>
      <div className="mx-auto flex min-h-40 w-full max-w-md flex-wrap items-center justify-center gap-x-4 gap-y-3 p-4 sm:p-6">
        <span className="flex min-w-0 items-center gap-2 text-[13.5px] font-medium">
          <Folder />
          <span className={deleted ? "text-muted-foreground line-through" : undefined}>Quarterly roadmap</span>
        </span>
        <ConfirmMorph
          label="Delete project"
          icon={<Trash />}
          prompt="Delete this project?"
          confirmMode={mode}
          onConfirm={async () => {
            await request(outcome === "fail");
            setDeleted(true);
          }}
          onUndo={async () => {
            await request(false, 700);
            setDeleted(false);
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Confirm with">
            <SegmentedControl aria-label="Confirm with" size="sm" value={mode} onValueChange={(v) => setMode(v as ConfirmMorphMode)} options={MODES} />
          </PanelRow>
          <PanelRow label="Next request">
            <SegmentedControl aria-label="Next request" size="sm" value={outcome} onValueChange={setOutcome} options={OUTCOMES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
