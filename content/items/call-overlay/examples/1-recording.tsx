"use client";

import { useEffect, useState } from "react";
import { RecordingOverlay } from "@/components/ui/some-uiux/call-overlay/call-overlay";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Recording";

const START_MS = 40_000;

export default function RecordingExample() {
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<null | "saved" | "discarded">(null);
  const [elapsedMs, setElapsedMs] = useState(START_MS);

  useEffect(() => {
    if (paused || done) return;
    const t = setInterval(() => setElapsedMs((v) => v + 1000), 1000);
    return () => clearInterval(t);
  }, [paused, done]);

  const startAgain = () => {
    setDone(null);
    setPaused(false);
    setElapsedMs(START_MS);
  };

  return (
    <>
      <div className="flex min-h-52 items-start justify-center py-6">
        {done ? (
          <p className="text-[13px] text-muted-foreground">{done === "saved" ? "The recording was saved to your library." : "The recording was discarded."}</p>
        ) : (
          <div className="w-full max-w-sm">
            <RecordingOverlay
              title="Voice note"
              paused={paused}
              onPausedChange={setPaused}
              onStop={() => setDone("saved")}
              onDiscard={() => setDone("discarded")}
              elapsedMs={elapsedMs}
              expanded={open}
              onExpandedChange={setOpen}
            >
              Saves to your library when you stop.
            </RecordingOverlay>
          </div>
        )}
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={open} onPressedChange={setOpen}>
              Open
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={startAgain}>
              Start again
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
