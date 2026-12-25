"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { routeAudio } from "./audio-graph";
import { IDLE_MIX, mixGains, mixStart, type Crossfade, type CrossfadeCurve } from "./now-playing-mix-utils";

export interface UseCrossfadeOptions {
  /** The element that is playing (useAudioPlayer().audio). */
  current: HTMLAudioElement | null | undefined;
  /** The element holding the next track, already given its src. */
  next: HTMLAudioElement | null | undefined;
  /** Seconds of overlap. */
  duration?: number;
  curve?: CrossfadeCurve;
  /** Tempo of the current track: the mix then starts on the bar before `duration` from the end. */
  bpm?: number;
  /** Seconds to the first beat. */
  beatOffset?: number;
  /** Off: nothing mixes, the track simply ends. */
  enabled?: boolean;
  /** The mix is over: make `next` the current track. */
  onDone?: () => void;
}

/**
 * Two audio elements through two gain nodes. Starts `duration` seconds before the end of `current` (the bar before that when
 * `bpm` is given), plays `next` under it and crosses the gains. Reports where it is so the UI can show it.
 */
export function useCrossfade({ current, next, duration = 6, curve = "equal-power", bpm, beatOffset = 0, enabled = true, onDone }: UseCrossfadeOptions): Crossfade {
  const [mix, setMix] = useState<Crossfade>({ ...IDLE_MIX, duration, curve });
  // Other elements or settings: whatever was mixing is over.
  const inputs = [current, next, enabled, duration, curve, bpm, beatOffset];
  const [seen, setSeen] = useState(inputs);
  if (inputs.some((v, i) => !Object.is(v, seen[i]))) {
    setSeen(inputs);
    setMix({ ...IDLE_MIX, duration, curve });
  }
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  // In the layout phase, so the old loop is gone before its next frame can report over the reset above.
  useLayoutEffect(() => {
    if (!enabled || !current || !next) return;
    let a;
    let b;
    try {
      a = routeAudio(current);
      b = routeAudio(next);
    } catch {
      return;
    }
    if (!a || !b) return;
    let raf = 0;
    let running = false;
    let finished = false;
    const reset = () => {
      a.gain.gain.value = 1;
      b.gain.gain.value = 1;
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const total = Number.isFinite(current.duration) ? current.duration : 0;
      if (total <= 0) return;
      const start = mixStart({ trackDuration: total, duration, bpm, beatOffset });
      const t = current.currentTime;
      if (!running && !finished && !current.paused && t >= start && t < total) {
        running = true;
        next.currentTime = 0;
        void a.ctx.resume().catch(() => {});
        void next.play().catch(() => {});
      }
      if (running) {
        const elapsed = Math.min(duration, Math.max(0, t - start));
        const progress = elapsed / duration;
        const g = mixGains(progress, curve);
        a.gain.gain.value = g.out;
        b.gain.gain.value = g.in;
        if (progress >= 1 || current.ended) {
          running = false;
          finished = true;
          reset();
          setMix({ active: false, progress: 1, elapsed: duration, duration, curve, start });
          done.current?.();
          return;
        }
        setMix({ active: true, progress, elapsed, duration, curve, start });
      } else {
        setMix((m) => (m.start === start && !m.active ? m : { active: false, progress: 0, elapsed: 0, duration, curve, start }));
        // Seeking back before the zone cancels a mix that had started.
        if (finished && t < start) finished = false;
      }
    };
    raf = requestAnimationFrame(tick);
    const onSeeked = () => {
      if (running && current.currentTime < (mixStart({ trackDuration: current.duration, duration, bpm, beatOffset }) || 0)) {
        running = false;
        next.pause();
        next.currentTime = 0;
        reset();
      }
    };
    // Pausing in the overlap pauses both, and playing brings both back.
    const onPause = () => {
      if (running && !current.ended) next.pause();
    };
    const onPlay = () => {
      if (running) void next.play().catch(() => {});
    };
    current.addEventListener("seeked", onSeeked);
    current.addEventListener("pause", onPause);
    current.addEventListener("play", onPlay);
    return () => {
      cancelAnimationFrame(raf);
      current.removeEventListener("seeked", onSeeked);
      current.removeEventListener("pause", onPause);
      current.removeEventListener("play", onPlay);
      if (running) next.pause();
      reset();
    };
  }, [current, next, enabled, duration, curve, bpm, beatOffset]);

  return mix;
}
