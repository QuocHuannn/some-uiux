"use client";
import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { routeAudio } from "./audio-graph";
import { foldLevels } from "./now-playing-mix-utils";

/**
 * The level of an audio element, one array of `bars` values (0 to 1) per frame while `active`. Undefined when idle, when the
 * browser has no Web Audio, or with reduced motion: Now Playing then draws its calm static bars.
 */
export function useAudioLevels(audio: HTMLAudioElement | null | undefined, active: boolean, bars = 5): number[] | undefined {
  const [levels, setLevels] = useState<number[] | undefined>(undefined);
  const on = !!audio && active;
  // Starting again starts without the last levels of the time before.
  const [wasOn, setWasOn] = useState(on);
  if (on !== wasOn) {
    setWasOn(on);
    if (on) setLevels(undefined);
  }
  useEffect(() => {
    if (!audio || !active || prefersReducedMotion()) return;
    let node;
    try {
      node = routeAudio(audio);
    } catch {
      node = null;
    }
    if (!node) return;
    void node.ctx.resume().catch(() => {});
    const bins = new Uint8Array(node.analyser.frequencyBinCount);
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      if (prefersReducedMotion()) {
        setLevels(undefined);
        return;
      }
      raf = requestAnimationFrame(tick);
      if (t - last < 33) return;
      last = t;
      node.analyser.getByteFrequencyData(bins);
      setLevels(foldLevels(bins, bars));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audio, active, bars]);
  return on ? levels : undefined;
}
