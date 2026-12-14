"use client";

import { useEffect, useState } from "react";
import { SaveState, type SaveStatus } from "@/components/ui/some-uiux/save-state/save-state";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Save State";

const STATES: SaveStatus[] = ["idle", "saving", "saved", "failed", "offline", "conflict"];

export default function SaveStateExample() {
  const [state, setState] = useState<SaveStatus>("saved");
  const [variant, setVariant] = useState<"inline" | "pill">("inline");
  const [size, setSize] = useState<"md" | "sm">("md");
  const [lastSavedAt, setLastSavedAt] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setLastSavedAt(Date.now() - 120_000), []);
  return (
    <>
      <div className="flex w-full max-w-[420px] items-center justify-between rounded-xl border bg-background px-4 py-3">
        <span className="text-[14px] font-medium">Agent instructions</span>
        <SaveState state={state} variant={variant} size={size} lastSavedAt={lastSavedAt} queued={3} conflictBy="Ana Reyes" onRetry={() => setState("saving")} onReview={() => {}} onResolve={() => setState("saved")} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <div className="flex flex-wrap gap-1">
              {STATES.map((s) => (
                <button key={s} type="button" className={state === s ? PRESSED : UNPRESSED} onClick={() => setState(s)}>{s}</button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Look">
            <div className="flex gap-1">
              {(["inline", "pill"] as const).map((v) => (
                <button key={v} type="button" className={variant === v ? PRESSED : UNPRESSED} onClick={() => setVariant(v)}>{v}</button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Size">
            <div className="flex gap-1">
              {(["md", "sm"] as const).map((v) => (
                <button key={v} type="button" className={size === v ? PRESSED : UNPRESSED} onClick={() => setSize(v)}>{v}</button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
