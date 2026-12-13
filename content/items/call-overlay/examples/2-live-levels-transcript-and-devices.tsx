"use client";

import { useEffect, useRef, useState } from "react";
import { RecordingOverlay } from "@/components/ui/some-uiux/call-overlay/call-overlay";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { LevelMeter, LiveCallOverlay, useMicLevel, type AudioDevice } from "@/components/ui/some-uiux/call-overlay/live-call-overlay";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Live levels, transcript and devices";

const LINES = [
  "Hi, this is Aria from the Relaybox help line. How can I help?",
  "Sure. I can see the order, it shipped on Tuesday.",
  "I can send a new label to your email right now.",
];
const MICROPHONES: AudioDevice[] = [
  { id: "built-in", label: "Built-in microphone" },
  { id: "headset", label: "Headset" },
];
const SPEAKERS: AudioDevice[] = [
  { id: "built-in", label: "Built-in speakers" },
  { id: "headset", label: "Headset" },
];

function useTicking(startMs: number) {
  const [ms, setMs] = useState(startMs);
  useEffect(() => {
    const t = setInterval(() => setMs((v) => v + 1000), 1000);
    return () => clearInterval(t);
  }, []);
  return ms;
}

/** A voice that is not there: a level that wanders between soft and loud, the way speech does. */
function useFakeVoice() {
  const [level, setLevel] = useState(0.6);
  useEffect(() => {
    const t = setInterval(() => setLevel(0.45 + Math.random() * 0.4), 120);
    return () => clearInterval(t);
  }, []);
  return level;
}

/** The real devices once the microphone is open (labels are only readable with permission); the sample list before. */
function useDeviceLists(granted: boolean) {
  const [lists, setLists] = useState({ microphones: MICROPHONES, speakers: SPEAKERS });
  useEffect(() => {
    if (!granted || !navigator.mediaDevices?.enumerateDevices) return;
    let alive = true;
    void navigator.mediaDevices.enumerateDevices().then((all) => {
      if (!alive) return;
      const pick = (kind: MediaDeviceKind, fallback: AudioDevice[]) => {
        const found = all.filter((d) => d.kind === kind && d.label).map((d) => ({ id: d.deviceId, label: d.label }));
        return found.length ? found : fallback;
      };
      setLists({ microphones: pick("audioinput", MICROPHONES), speakers: pick("audiooutput", SPEAKERS) });
    });
    return () => {
      alive = false;
    };
  }, [granted]);
  return lists;
}

export default function LiveCallOverlayExample() {
  const [open, setOpen] = useState(true);
  const [muted, setMuted] = useState(false);
  const [line, setLine] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const callMs = useTicking(97_000);
  const noteMs = useTicking(40_000);
  const agentLevel = useFakeVoice();
  const devices = useDeviceLists(stream !== null);
  const note = useMicLevel(stream, { active: !muted });
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const t = setInterval(() => setLine((i) => (i + 1) % LINES.length), 3500);
    return () => clearInterval(t);
  }, []);
  // The stream is ours: stop its tracks when the example goes away.
  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);

  const toggleMic = async () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStream(null);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = s;
      setStream(s);
      setMicError(null);
    } catch {
      setMicError("The microphone is not available here.");
    }
  };

  return (
    <>
      <div className="flex min-h-72 flex-col items-center justify-start gap-3 py-6">
        <div className="w-full max-w-sm">
          <LiveCallOverlay
            name="Aria"
            status="live"
            speaker="agent"
            muted={muted}
            onMutedChange={setMuted}
            elapsedMs={callMs}
            stream={stream}
            agentLevel={agentLevel}
            transcript={{ who: "Aria", text: LINES[line]! }}
            microphones={devices.microphones}
            speakers={devices.speakers}
            expanded={open}
            onExpandedChange={setOpen}
          />
        </div>
        <div className="w-full max-w-sm">
          <RecordingOverlay title="Voice note" elapsedMs={noteMs} meter={<LevelMeter levels={note.levels} />}>
            Saves to your library when you stop.
          </RecordingOverlay>
        </div>
        {micError && <p className="text-[12.5px] text-muted-foreground">{micError}</p>}
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={open} onPressedChange={setOpen}>
              Open
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={muted} onPressedChange={setMuted}>
              Muted
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={toggleMic}>
              {stream ? "Stop my microphone" : "Use my microphone"}
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
