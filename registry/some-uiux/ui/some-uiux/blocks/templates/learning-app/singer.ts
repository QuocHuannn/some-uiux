"use client";
/** @registry part-of="template-learning-app" */
/* The birds' voices: strokes of pitch over time, sung by one oscillator per song through a little outdoor echo. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Bird, Stroke } from "./course-data";

export const lengthOf = (strokes: readonly Stroke[]) => strokes.reduce((end, s) => Math.max(end, s.t + s.d), 0);

/** The whole song of a bird. */
export const songOf = (b: Bird): Stroke[] => b.phrases.flat();

/** Lays phrases end to end in a given order, keeping the breath between them. */
export function joinPhrases(phrases: readonly Stroke[][], order: readonly number[], gap = 0.22): Stroke[] {
  const out: Stroke[] = [];
  let at = 0;
  for (const i of order) {
    const phrase = phrases[i];
    if (!phrase?.length) continue;
    const from = Math.min(...phrase.map((s) => s.t));
    for (const s of phrase) out.push({ ...s, t: s.t - from + at });
    at += lengthOf(phrase) - from + gap;
  }
  return out;
}

/** One singer in a performance. */
export interface Part {
  strokes: readonly Stroke[];
  /** Seconds after the start. */
  at?: number;
  gain?: number;
  /** -1 left to 1 right. */
  pan?: number;
}

interface Rig {
  ctx: AudioContext;
  out: AudioNode;
}

function build(): Rig | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  let ctx: AudioContext;
  try {
    ctx = new Ctx();
  } catch {
    // No Web Audio here, or the machine has no way to play it.
    return null;
  }
  const out = ctx.createGain();
  out.gain.value = 0.5;
  const level = ctx.createDynamicsCompressor();
  out.connect(level).connect(ctx.destination);
  // A second of fading noise stands in for the hedges and walls the song comes back from.
  const echo = ctx.createConvolver();
  const tail = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = tail.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.5);
  }
  echo.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.16;
  out.connect(echo).connect(wet).connect(level);
  return { ctx, out };
}

function sing(rig: Rig, part: Part, from: number, speed: number): AudioScheduledSourceNode {
  const { ctx } = rig;
  const voice = ctx.createOscillator();
  const breath = ctx.createGain();
  const low = Math.min(...part.strokes.flatMap((s) => s.f)) < 1;
  // Doves and pigeons are hoarse rather than whistled.
  voice.type = low ? "triangle" : "sine";
  breath.gain.value = 0;
  const start = from + (part.at ?? 0) / speed;
  for (const s of part.strokes) {
    const t = start + s.t / speed;
    const d = s.d / speed;
    const edge = Math.min(0.014, d / 3);
    const loud = (part.gain ?? 0.6) * (s.a ?? 1);
    s.f.forEach((f, i) => {
      const hz = f * 1000;
      if (i === 0) voice.frequency.setValueAtTime(hz, t);
      else voice.frequency.linearRampToValueAtTime(hz, t + (d * i) / Math.max(1, s.f.length - 1));
    });
    breath.gain.setValueAtTime(0, t);
    breath.gain.linearRampToValueAtTime(loud, t + edge);
    breath.gain.setValueAtTime(loud, t + d - edge);
    breath.gain.linearRampToValueAtTime(0, t + d);
  }
  const pan = ctx.createStereoPanner();
  pan.pan.value = part.pan ?? 0;
  voice.connect(breath).connect(pan).connect(rig.out);
  voice.start(start);
  voice.stop(start + lengthOf(part.strokes) / speed + 0.1);
  return voice;
}

export interface Singer {
  /** The name of what is playing, or null. */
  playing: string | null;
  /** Sings the parts under a name; the same name again stops it. */
  play: (name: string, parts: readonly Part[], options?: { seconds?: number; speed?: number }) => void;
  stop: () => void;
  /** Opens the sound inside a press, for a song that starts by itself a moment later. */
  wake: () => void;
  /** False once the browser has turned out to have no Web Audio. */
  able: boolean;
}

/** With `muted` nothing sounds, but the time still runs, so a playhead can cross the picture. */
export function useSinger(muted: boolean): Singer {
  const rig = useRef<Rig | null>(null);
  const voices = useRef<AudioScheduledSourceNode[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const [playing, setPlaying] = useState<string | null>(null);
  const [able, setAble] = useState(true);
  const current = useRef<string | null>(null);

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    for (const v of voices.current) {
      try {
        v.stop();
      } catch {
        // It had not started, or had ended on its own.
      }
      v.disconnect();
    }
    voices.current = [];
    current.current = null;
    setPlaying(null);
  }, []);

  const open = useCallback(() => {
    rig.current ??= build();
    if (rig.current) void rig.current.ctx.resume();
    else setAble(false);
    return rig.current;
  }, []);
  const wake = useCallback(() => {
    if (!muted) open();
  }, [muted, open]);

  const play = useCallback<Singer["play"]>(
    (name, parts, { seconds, speed = 1 } = {}) => {
      const same = current.current === name;
      stop();
      if (same || document.hidden) return;
      const length = seconds ?? Math.max(...parts.map((p) => (p.at ?? 0) + lengthOf(p.strokes)));
      let wait = 0;
      if (!muted) {
        const r = open();
        if (r) {
          wait = 0.06;
          voices.current = parts.map((p) => sing(r, p, r.ctx.currentTime + wait, speed));
        }
      }
      current.current = name;
      setPlaying(name);
      timer.current = window.setTimeout(stop, (length / speed + wait) * 1000 + 60);
    },
    [muted, open, stop],
  );

  // Turning the sound off, hiding the tab or leaving the page ends the song.
  useEffect(() => {
    const onHide = () => document.hidden && stop();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      stop();
    };
  }, [muted, stop]);
  useEffect(
    () => () => {
      void rig.current?.ctx.close();
      rig.current = null;
    },
    [],
  );

  return { playing, play, stop, wake, able };
}
