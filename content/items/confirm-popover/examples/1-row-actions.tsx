"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Row actions";

interface Key {
  id: string;
  name: string;
  hint: string;
  used: string;
}

const KEYS: Key[] = [
  { id: "k1", name: "Ingest worker", hint: "sk_live_…41ad", used: "Used 3 minutes ago" },
  { id: "k2", name: "Nightly export", hint: "sk_live_…9c07", used: "Used yesterday" },
  { id: "k3", name: "Local testing for the evaluation harness on the staging cluster", hint: "sk_test_…e3f2", used: "Never used" },
];

const TONES = [
  { value: "danger", label: "Danger" },
  { value: "neutral", label: "Neutral" },
];
const SIZES = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
];

const wait = (ms: number) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  window.setTimeout(resolve, ms);
  return promise;
};

export default function RowActionsExample() {
  const [tone, setTone] = useState<"danger" | "neutral">("danger");
  const [size, setSize] = useState<"sm" | "md">("sm");
  const [revoked, setRevoked] = useState<string[]>([]);
  return (
    <>
      <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
        <ul aria-label="API keys" className="divide-y divide-border rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border)]">
          {KEYS.map((k) => {
            const gone = revoked.includes(k.id);
            return (
              <li key={k.id} className="flex min-w-0 items-center gap-3 px-3.5 py-3">
                <div className="min-w-0 flex-1">
                  <p title={k.name} className={gone ? "truncate text-[13.5px] font-medium text-muted-foreground line-through" : "truncate text-[13.5px] font-medium"}>
                    {k.name}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    <span className="font-mono">{k.hint}</span> · {gone ? "Revoked" : k.used}
                  </p>
                </div>
                <ConfirmPopover
                  size={size}
                  tone={tone}
                  align="end"
                  width={300}
                  disabled={gone}
                  title={`Revoke ${k.name}?`}
                  description="Requests signed with this key start failing within a minute. Services using it need a new key."
                  confirmLabel="Revoke key"
                  pendingLabel="Revoking"
                  doneLabel="Revoked"
                  onConfirm={() => wait(800)}
                  onDone={() => setRevoked((r) => [...r, k.id])}
                >
                  Revoke
                </ConfirmPopover>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
          <span>The card grows from the button toward the row and stays inside the window.</span>
          {revoked.length > 0 && (
            <button type="button" onClick={() => setRevoked([])} className="flex-none rounded-[5px] px-0.5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Reset
            </button>
          )}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as "danger" | "neutral")} options={TONES} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
