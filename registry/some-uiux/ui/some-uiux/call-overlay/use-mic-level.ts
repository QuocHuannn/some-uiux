"use client";
/* useMicLevel: how loud a MediaStream is, 0 to 1, read from an AnalyserNode. You open the microphone (getUserMedia) and you stop
   its tracks; the hook only listens. It never asks for permission and never stops a track. */

import { useEffect, useRef, useState } from "react";
import { level as clampLevel, rmsLevel, smoothLevel } from "@/components/ui/some-uiux/call-overlay/call-state";

export interface MicLevelOptions {
  /** How often to read the analyser, in ms. Default 80. */
  everyMs?: number;
  /** How many recent readings `levels` keeps, newest last. Default 5 (one per bar of the meter). */
  history?: number;
  /** Listen only while true (pause it when muted or hidden). Default true. */
  active?: boolean;
}

export interface MicLevel {
  /** The current level, 0 to 1, smoothed: it rises at once and falls back slowly. */
  level: number;
  /** The last `history` levels, oldest first. */
  levels: number[];
}

type AudioContextCtor = typeof AudioContext;
function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === "undefined") return undefined;
  if (typeof window.AudioContext === "function") return window.AudioContext;
  // Older Safari only has the prefixed constructor.
  const legacy: unknown = "webkitAudioContext" in window ? window.webkitAudioContext : undefined;
  return typeof legacy === "function" ? (legacy as AudioContextCtor) : undefined;
}

/** An AnalyserNode reading of `stream`, 0 to 1, every `everyMs`. A null stream, no audio track or `active: false` reads as silence. */
export function useMicLevel(stream: MediaStream | null | undefined, { everyMs = 80, history = 5, active = true }: MicLevelOptions = {}): MicLevel {
  const [state, setState] = useState<MicLevel>(() => ({ level: 0, levels: [] }));
  const lastRef = useRef(0);

  useEffect(() => {
    const Ctor = audioContextCtor();
    if (!stream || !active || !Ctor || stream.getAudioTracks().length === 0) {
      lastRef.current = 0;
      setState({ level: 0, levels: [] });
      return;
    }
    const ctx = new Ctor();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    // A context made without a gesture starts suspended in some browsers; resuming is harmless when it is already running.
    void ctx.resume().catch(() => undefined);
    const id = window.setInterval(() => {
      analyser.getByteTimeDomainData(buf);
      const next = smoothLevel(lastRef.current, rmsLevel(buf));
      lastRef.current = next;
      setState((s) => ({ level: next, levels: [...s.levels, next].slice(-Math.max(1, history)) }));
    }, Math.max(16, everyMs));
    return () => {
      window.clearInterval(id);
      source.disconnect();
      // Closing the context releases the audio graph only; the stream's tracks stay yours.
      void ctx.close().catch(() => undefined);
    };
  }, [stream, active, everyMs, history]);

  return state;
}

/** The same smoothing and history for a level you already have (an agent's voice from your TTS or a WebRTC stats reading). */
export function useLevelHistory(value: number | undefined, { everyMs = 80, history = 5, active = true }: MicLevelOptions = {}): MicLevel {
  const [state, setState] = useState<MicLevel>(() => ({ level: 0, levels: [] }));
  const valueRef = useRef(0);
  valueRef.current = clampLevel(value ?? 0);
  const lastRef = useRef(0);

  useEffect(() => {
    if (value === undefined || !active) {
      lastRef.current = 0;
      setState({ level: 0, levels: [] });
      return;
    }
    const id = window.setInterval(() => {
      const next = smoothLevel(lastRef.current, valueRef.current);
      lastRef.current = next;
      setState((s) => ({ level: next, levels: [...s.levels, next].slice(-Math.max(1, history)) }));
    }, Math.max(16, everyMs));
    return () => window.clearInterval(id);
    // `value` only matters for whether it is given; its reading is taken from the ref on each tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value === undefined, active, everyMs, history]);

  return state;
}
