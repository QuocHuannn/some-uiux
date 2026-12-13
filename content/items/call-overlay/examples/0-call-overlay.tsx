"use client";

import { useEffect, useState } from "react";
import { CallOverlay, type CallSpeaker, type CallStatus } from "@/components/ui/some-uiux/call-overlay/call-overlay";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Call Overlay";

/** The demo's clock: counts on from `startMs` each second while `running`, and holds while it is not. */
function useDemoClock(startMs: number, running: boolean) {
  const [ms, setMs] = useState(startMs);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setMs((v) => v + 1000), 1000);
    return () => clearInterval(t);
  }, [running]);
  return ms;
}

type SpeakerKey = "none" | "agent" | "you";
const SPEAKER: Record<SpeakerKey, CallSpeaker> = { none: null, agent: "agent", you: "you" };

export default function CallOverlayExample() {
  const [status, setStatus] = useState<CallStatus>("live");
  const [speaker, setSpeaker] = useState<SpeakerKey>("agent");
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [open, setOpen] = useState(true);
  const elapsedMs = useDemoClock(254_000, status === "live");

  return (
    <>
      <div className="flex min-h-64 items-start justify-center py-6">
        <div className="w-full max-w-sm">
          <CallOverlay
            name="Aria"
            status={status}
            speaker={SPEAKER[speaker]}
            muted={muted}
            onMutedChange={setMuted}
            recording={recording}
            onRecordingChange={setRecording}
            onHoldChange={(hold) => setStatus(hold ? "hold" : "live")}
            onEnd={() => setStatus("ended")}
            elapsedMs={elapsedMs}
            expanded={open}
            onExpandedChange={setOpen}
          />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Status">
            <SegmentedControl
              aria-label="Status"
              size="sm"
              value={status}
              onValueChange={(v) => setStatus(v as CallStatus)}
              options={[
                { value: "connecting", label: "Connecting" },
                { value: "live", label: "Live" },
                { value: "hold", label: "Hold" },
                { value: "ended", label: "Ended" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Speaker">
            <SegmentedControl
              aria-label="Speaker"
              size="sm"
              value={speaker}
              onValueChange={(v) => setSpeaker(v as SpeakerKey)}
              options={[
                { value: "none", label: "Nobody" },
                { value: "agent", label: "Aria" },
                { value: "you", label: "You" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={muted} onPressedChange={setMuted}>
              Muted
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={recording} onPressedChange={setRecording}>
              Recording
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={open} onPressedChange={setOpen}>
              Open
            </Toggle>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
