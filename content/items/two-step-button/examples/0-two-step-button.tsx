"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TwoStepButton } from "@/components/ui/some-uiux/two-step-button/two-step-button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Two-Step Button";
export const flush = true;

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];
const TIMEOUTS = [
  { value: "2000", label: "2s" },
  { value: "3000", label: "3s" },
  { value: "5000", label: "5s" },
];

const KEYS = [
  { id: "k1", name: "Staging deploys", hint: "sk_live_…a41f · used 4 min ago" },
  { id: "k2", name: "Nightly export job", hint: "sk_live_…07cd · used yesterday" },
  { id: "k3", name: "Old laptop CLI", hint: "sk_live_…9e2b · unused for 81 days" },
];

const request = (fails: boolean) => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  window.setTimeout(() => (fails ? reject(new Error("offline")) : resolve()), 800);
  return promise;
};

export default function TwoStepButtonExample() {
  const [outcome, setOutcome] = useState("ok");
  const [timeout, setTimeoutMs] = useState("3000");
  const [revoked, setRevoked] = useState<string[]>([]);
  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-3 px-4 py-10">
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        {KEYS.map((key) => {
          const gone = revoked.includes(key.id);
          return (
            <li key={key.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p id={`key-${key.id}`} className={gone ? "text-[13.5px] font-medium text-muted-foreground line-through" : "text-[13.5px] font-medium"}>
                  {key.name}
                </p>
                <p className="truncate font-mono text-[11.5px] text-muted-foreground">{key.hint}</p>
              </div>
              <TwoStepButton
                size="sm"
                timeout={Number(timeout)}
                armedLabel="Press again to revoke"
                pendingLabel="Revoking…"
                doneLabel="Revoked"
                failedLabel="Couldn’t revoke"
                disarmedText={`${key.name} was not revoked.`}
                resetAfter={gone ? 0 : 1800}
                aria-describedby={`key-${key.id}`}
                onConfirm={async () => {
                  await request(outcome === "fail");
                  setRevoked((r) => [...r, key.id]);
                }}
              >
                Revoke
              </TwoStepButton>
            </li>
          );
        })}
      </ul>
      <p className="text-[12.5px] text-muted-foreground">A fast double click only arms the button. Escape, tabbing away or waiting puts it back.</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl aria-label="Outcome" size="sm" options={OUTCOMES} value={outcome} onValueChange={setOutcome} />
          </PanelRow>
          <PanelRow label="Armed for">
            <SegmentedControl aria-label="Armed for" size="sm" options={TIMEOUTS} value={timeout} onValueChange={setTimeoutMs} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
