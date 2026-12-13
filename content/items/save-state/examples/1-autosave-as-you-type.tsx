"use client";

import { useEffect, useState } from "react";
import { SaveState, type SaveStatus } from "@/components/ui/some-uiux/save-state/save-state";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Autosave as you type";

export default function AutosaveExample() {
  const [text, setText] = useState("You are a helpful release assistant.");
  const [state, setState] = useState<SaveStatus>("idle");
  const [savedAt, setSavedAt] = useState<number | undefined>(undefined);
  const [failNext, setFailNext] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (state !== "saving") return;
    const t = setTimeout(() => {
      if (offline) return setState("offline");
      if (failNext) {
        setFailNext(false);
        return setState("failed");
      }
      setSavedAt(Date.now());
      setState("saved");
    }, 700);
    return () => clearTimeout(t);
  }, [state, failNext, offline]);

  return (
    <>
      <div className="w-full max-w-[460px] space-y-2 rounded-xl border bg-background p-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium">Instructions</span>
          <SaveState state={state} lastSavedAt={savedAt} onRetry={() => setState("saving")} />
        </div>
        <textarea
          aria-label="Instructions"
          className="min-h-24 w-full rounded-md border bg-transparent p-2 text-[14px]"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setState("saving");
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next save fails">
            <button type="button" className={failNext ? PRESSED : UNPRESSED} aria-pressed={failNext} onClick={() => setFailNext((f) => !f)}>{failNext ? "On" : "Off"}</button>
          </PanelRow>
          <PanelRow label="Offline">
            <button type="button" className={offline ? PRESSED : UNPRESSED} aria-pressed={offline} onClick={() => setOffline((o) => !o)}>{offline ? "On" : "Off"}</button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
