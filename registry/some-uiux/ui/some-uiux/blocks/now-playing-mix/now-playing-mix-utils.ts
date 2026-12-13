import type { NowPlayingTrack } from "@/components/ui/some-uiux/now-playing/now-playing";

export type CrossfadeCurve = "equal-power" | "linear";

/** One row of the up-next list. */
export interface QueueItem extends NowPlayingTrack {
  id: string;
  /** Where the audio is, for useCrossfade. */
  src?: string;
}

/** What useCrossfade reports. */
export interface Crossfade {
  /** A mix is running now. */
  active: boolean;
  /** 0 to 1 along the mix. */
  progress: number;
  /** Seconds into the mix. */
  elapsed: number;
  /** Seconds the mix lasts. */
  duration: number;
  curve: CrossfadeCurve;
  /** Second of the current track where the mix starts, or null until the length is known. Mark it on the scrubber with markFrom. */
  start: number | null;
}

export const IDLE_MIX: Crossfade = { active: false, progress: 0, elapsed: 0, duration: 6, curve: "equal-power", start: null };

/** Gains of the outgoing and the incoming track at `progress` (0 to 1). Equal-power keeps the loudness even through the middle. */
export function mixGains(progress: number, curve: CrossfadeCurve = "equal-power"): { out: number; in: number } {
  const p = Math.min(1, Math.max(0, progress));
  if (curve === "linear") return { out: 1 - p, in: p };
  return { out: Math.cos((p * Math.PI) / 2), in: Math.sin((p * Math.PI) / 2) };
}

/**
 * The second of the current track where the mix starts: `duration` before the end, or, with a `bpm`, the bar (4 beats) before that,
 * so the tracks change on a downbeat. `beatOffset` is where the first beat falls, in seconds.
 */
export function mixStart({ trackDuration, duration, bpm, beatOffset = 0 }: { trackDuration: number; duration: number; bpm?: number; beatOffset?: number }): number {
  const raw = Math.max(0, trackDuration - duration);
  if (!bpm || bpm <= 0) return raw;
  const bar = (4 * 60) / bpm;
  const snapped = raw - (((raw - beatOffset) % bar) + bar) % bar;
  return Math.max(0, snapped);
}

/** Folds an analyser's frequency bins into `bars` values 0 to 1 (log-spaced, so the bass does not take every bar). */
export function foldLevels(bins: ArrayLike<number>, bars: number): number[] {
  const out: number[] = [];
  const usable = Math.max(bars, Math.floor(bins.length * 0.6));
  for (let b = 0; b < bars; b++) {
    const from = Math.floor(Math.pow(usable, b / bars));
    const to = Math.max(from + 1, Math.floor(Math.pow(usable, (b + 1) / bars)));
    let sum = 0;
    for (let i = from; i < to && i < bins.length; i++) sum += bins[i]!;
    out.push(Math.min(1, Math.max(0.08, sum / (to - from) / 255)));
  }
  return out;
}
