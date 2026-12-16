"use client";

import { useState } from "react";
import { VoiceRecorder, type VoiceNote } from "@/components/ui/some-uiux/voice-recorder/voice-recorder";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Voice Recorder";
export const flush = true;

/** Speech-like bar heights from a seed: syllables that rise and fall, with short pauses. */
function peaksFor(seed: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const syllable = Math.abs(Math.sin(i * 0.9 + seed)) * 0.6 + Math.abs(Math.sin(i * 0.23 + seed * 2)) * 0.4;
    const pause = Math.sin(i * 0.31 + seed * 3) > 0.82 ? 0.1 : 1;
    return Math.round(Math.min(1, 0.12 + syllable * 0.85 * pause) * 100) / 100;
  });
}

/**
 * A soft hum shaped by the peaks, rendered to a WAV file on first play, so the sample notes have real audio without
 * shipping recordings.
 */
function hum(peaks: number[], seconds: number, pitch: number) {
  return async () => {
    const rate = 16000;
    const n = Math.round(seconds * rate);
    const data = new DataView(new ArrayBuffer(44 + n * 2));
    const text = (o: number, s: string) => [...s].forEach((c, i) => data.setUint8(o + i, c.charCodeAt(0)));
    text(0, "RIFF");
    data.setUint32(4, 36 + n * 2, true);
    text(8, "WAVEfmt ");
    data.setUint32(16, 16, true);
    data.setUint16(20, 1, true);
    data.setUint16(22, 1, true);
    data.setUint32(24, rate, true);
    data.setUint32(28, rate * 2, true);
    data.setUint16(32, 2, true);
    data.setUint16(34, 16, true);
    text(36, "data");
    data.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const env = peaks[Math.min(peaks.length - 1, Math.floor((i / n) * peaks.length))] ?? 0;
      const v = (Math.sin(2 * Math.PI * pitch * t) * 0.6 + Math.sin(2 * Math.PI * pitch * 2.01 * t) * 0.25) * env * 0.35;
      data.setInt16(44 + i * 2, Math.round(v * 32767), true);
    }
    return URL.createObjectURL(new Blob([data.buffer], { type: "audio/wav" }));
  };
}

const NOTES: VoiceNote[] = [
  { id: "n1", from: "Ines", duration: 12, peaks: peaksFor(1.7, 60), src: hum(peaksFor(1.7, 60), 12, 196), meta: "07:52" },
  { id: "n2", from: "Tomás", duration: 5, peaks: peaksFor(4.2, 25), src: hum(peaksFor(4.2, 25), 5, 147), meta: "08:05" },
];

export default function VoiceRecorderExample() {
  const [sent, setSent] = useState<{ seconds: number; bytes: number; type: string } | null>(null);
  const [discarded, setDiscarded] = useState(0);
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <VoiceRecorder
          title="Trail crew · North loop"
          subtitle="Ines, Tomás and you"
          defaultNotes={NOTES}
          sentMeta="Just sent"
          onSend={(note, audio) => setSent({ seconds: Math.round(note.duration * 10) / 10, bytes: audio.size, type: audio.type })}
          onDiscard={() => setDiscarded((d) => d + 1)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Last sent">
            <span className="text-sm tabular-nums text-muted-foreground">{sent ? `${sent.seconds}s, ${Math.round(sent.bytes / 1024)} KB ${sent.type}` : "Nothing yet"}</span>
          </PanelRow>
          <PanelRow label="Discarded">
            <span className="text-sm tabular-nums text-muted-foreground">{discarded}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
