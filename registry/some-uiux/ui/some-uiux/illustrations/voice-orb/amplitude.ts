"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A speech-like 0–1 curve at time `t` (seconds): phrases of syllables with short pauses between them. */
export function speechEnvelope(t: number): number {
  const phrase = 0.5 + 0.5 * Math.sin(t * 0.9 + 1.3) * Math.sin(t * 0.37 + 0.4) + 0.12;
  const syllable = 0.6 * Math.abs(Math.sin(t * 7.3)) + 0.4 * Math.abs(Math.sin(t * 11.1 + 0.8));
  return clamp01(Math.max(0, phrase) * (0.22 + 0.78 * syllable) * 1.1);
}

/** A speech-like 0–1 curve for demos. One timer at ~30 fps, only while `on`. 0 while off. */
export function useSimulatedAmplitude(on: boolean): number {
  const [amp, setAmp] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => setAmp(speechEnvelope(performance.now() / 1000)), 33);
    return () => {
      window.clearInterval(id);
      setAmp(0);
    };
  }, [on]);
  return on ? amp : 0;
}

export interface MicAmplitude {
  /** 0–1 loudness (fast attack, slower release). */
  amplitude: number;
  /** The microphone stream is open. */
  active: boolean;
  /** Why it could not start (permission denied, no device, unsupported). */
  error: string | null;
}

const MIC_OFF: MicAmplitude = { amplitude: 0, active: false, error: null };
const MIC_MISSING: MicAmplitude = { amplitude: 0, active: false, error: "Microphone is not available in this browser." };
const never = () => () => {};
const canRecord = () => !!navigator.mediaDevices?.getUserMedia;

/** Loudness from the microphone while `on`. Asks once, stops the stream when off. Audio never leaves the page. */
export function useMicAmplitude(on: boolean): MicAmplitude {
  const [state, setState] = useState<MicAmplitude>(MIC_OFF);
  const supported = useSyncExternalStore(never, canRecord, () => true);
  useEffect(() => {
    if (!on || !canRecord()) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let timer = 0;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctx = new AC();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        ctx.createMediaStreamSource(s).connect(analyser);
        const buf = new Uint8Array(analyser.fftSize);
        let level = 0;
        setState({ amplitude: 0, active: true, error: null });
        timer = window.setInterval(() => {
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = ((buf[i] ?? 128) - 128) / 128;
            sum += v * v;
          }
          const raw = clamp01(Math.sqrt(sum / buf.length) * 4.5);
          level += (raw - level) * (raw > level ? 0.6 : 0.15);
          setState((p) => ({ ...p, amplitude: level }));
        }, 33);
      })
      .catch((e: unknown) => {
        // The level could not be read after all: the microphone must not stay open for nothing.
        stream?.getTracks().forEach((t) => t.stop());
        if (!cancelled) setState({ amplitude: 0, active: false, error: e instanceof Error ? e.message : "Microphone permission was denied." });
      });
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      setState(MIC_OFF);
    };
  }, [on]);
  if (!on) return MIC_OFF;
  return supported ? state : MIC_MISSING;
}
