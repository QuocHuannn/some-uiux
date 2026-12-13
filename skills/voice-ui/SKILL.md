---
name: some-uiux-voice-ui
description: Build voice-mode UI with some-uiux - the call overlay (connecting, live, hold, muted, recording, ended), recording pill, waveforms and microphone levels, plus the voice session, voice button, visualizers and transcript. Use when adding a voice agent, a call screen, dictation or audio recording UI.
---

# Voice UI

some-uiux draws the voice interface. It does not do speech-to-text, text-to-speech or realtime transport: your provider's SDK does that, and you pass its state (status, who is speaking, levels, turns) into the components.

## Core parts

| Job | Part | Install |
| --- | --- | --- |
| A call: connecting, live, hold, muted, recording, ended; pill that opens into a card | `CallOverlay` | `@some-uiux/call-overlay` |
| A recording in progress: pause, stop, discard | `RecordingOverlay` (same item) | `@some-uiux/call-overlay` |
| Audio as bars: a static waveform, a scrolling one, a scrubber | `Waveform`, `ScrollingWaveform`, `WaveformScrubber` | `@some-uiux/waveform` |
| Mic level helpers | `rmsLevel`, `smoothLevel`, `barHeights` from `call-overlay` | (same item) |

```bash
npx shadcn@latest add @some-uiux/call-overlay @some-uiux/waveform
```

## A call screen

```tsx
"use client";
import { useEffect, useRef, useState } from "react";
import { CallOverlay, rmsLevel, smoothLevel, type CallSpeaker, type CallStatus } from "@/components/ui/some-uiux/call-overlay/call-overlay";

/** Microphone loudness 0..1 from a MediaStream, smoothed so bars do not flicker. */
function useMicLevel(stream: MediaStream | null) {
  const [level, setLevel] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (!stream) return;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    let raf = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      last.current = smoothLevel(last.current, rmsLevel(buf));
      setLevel(last.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      void ctx.close();
    };
  }, [stream]);
  return level;
}

export function VoiceCall({ agentName, startCall }: { agentName: string; startCall: () => Promise<{ mic: MediaStream; hangUp: () => void }> }) {
  const [status, setStatus] = useState<CallStatus>("connecting");
  const [speaker, setSpeaker] = useState<CallSpeaker>(null);
  const [muted, setMuted] = useState(false);
  const [mic, setMic] = useState<MediaStream | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const hangUp = useRef<() => void>(() => {});
  const level = useMicLevel(mic);

  useEffect(() => {
    let alive = true;
    startCall().then((call) => {
      if (!alive) return call.hangUp();
      hangUp.current = call.hangUp;
      setMic(call.mic);
      setStatus("live");
    });
    return () => {
      alive = false;
      hangUp.current();
    };
  }, [startCall]);

  useEffect(() => {
    if (status !== "live") return;
    const t = setInterval(() => setElapsedMs((ms) => ms + 1000), 1000);
    return () => clearInterval(t);
  }, [status]);

  // Who is speaking: your provider tells you about the agent; the mic level tells you about the caller.
  useEffect(() => {
    if (!muted && level > 0.12) setSpeaker("you");
    else setSpeaker((s) => (s === "you" ? null : s));
  }, [level, muted]);

  return (
    <CallOverlay
      name={agentName}
      status={status}
      speaker={speaker}
      muted={muted}
      onMutedChange={(m) => {
        setMuted(m);
        mic?.getAudioTracks().forEach((track) => (track.enabled = !m));
      }}
      onHoldChange={(hold) => setStatus(hold ? "hold" : "live")}
      onEnd={() => {
        hangUp.current();
        setStatus("ended");
      }}
      elapsedMs={elapsedMs}
      defaultExpanded
    />
  );
}
```

`CallOverlay` also takes `transcript` and `devices` (any node), `meter` (replaces the built-in bars), `recording` / `onRecordingChange`, `confirmEnd` (default true: End asks once), `tone` (`"surface"` default, `"inverse"`, `"auto"`) and `accent`.

## Waveforms

```tsx
import { Waveform, ScrollingWaveform } from "@/components/ui/some-uiux/waveform/waveform";

export function Clip({ peaks, progress, live }: { peaks: number[]; progress: number; live: boolean }) {
  return (
    <div className="grid gap-3 text-foreground">
      <Waveform data={peaks} progress={progress} label="Voice memo, 42 seconds" height={48} />
      <ScrollingWaveform paused={!live} label="Live input" height={32} />
    </div>
  );
}
```

`peaks` are 0..1 values; `peaksFromAudioBuffer(buffer, count)` in `waveform-utils.ts` makes them from decoded audio.

## More parts

The full voice mode is ready-made: `voice-session` (status, agent state, visualizer, mute, mic picker, transcript, text fallback, DTMF keypad), `voice-button` (press or hold to talk, with a live level), `live-waveform` (and its `useMicrophone` hook), `bar-visualizer`, `aura-orb`, `voice-visualizer`, `mic-selector`, `transcript-viewer`, `dtmf-keypad`, `voice-form` and `call-overlay-live`. They take the same kind of state: a status, an agent state (`idle`, `listening`, `thinking`, `speaking`), a `MediaStream` or a 0..1 level.

## Pitfalls

- Ask for the microphone only after a user gesture (a Start or Call button), and show what you are doing while the permission prompt is open (`status="connecting"`).
- Stop every track (`stream.getTracks().forEach((t) => t.stop())`) and close the `AudioContext` when the call ends, or the browser keeps the mic indicator on.
- Muting should disable the track, not only flip the icon.
- Do not animate levels faster than the screen: one `requestAnimationFrame` per frame, smoothed with `smoothLevel`.
- Keep a text path: a transcript and a way to type. Voice-only UI excludes people who cannot speak or hear.
- Under reduced motion the kit's bars and orbs hold still; your own meters should too.
