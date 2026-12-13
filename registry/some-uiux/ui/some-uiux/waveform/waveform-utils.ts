/** @registry part-of="waveform" */
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/waveform.tsx @1909af6.
   Pure helpers for waveforms: no React, no DOM. Levels are numbers from 0 (silence) to 1 (the loudest bar). */

export const clamp01 = (v: number) => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);

/**
 * `data` stretched or squeezed to `count` bars. Squeezing keeps the loudest value of each bucket (a short peak never
 * disappears); stretching interpolates between neighbours. Values are clamped to 0..1.
 */
export function resample(data: readonly number[], count: number): number[] {
  const n = Math.max(0, Math.floor(count));
  const len = data.length;
  if (n === 0 || len === 0) return [];
  if (len === n) return data.map(clamp01);
  const out = new Array<number>(n);
  if (len > n) {
    for (let i = 0; i < n; i++) {
      const from = Math.floor((i * len) / n);
      const to = Math.max(from + 1, Math.floor(((i + 1) * len) / n));
      let peak = 0;
      for (let j = from; j < to; j++) peak = Math.max(peak, clamp01(data[j] ?? 0));
      out[i] = peak;
    }
    return out;
  }
  for (let i = 0; i < n; i++) {
    const at = n === 1 ? 0 : (i * (len - 1)) / (n - 1);
    const lo = Math.floor(at);
    const hi = Math.min(len - 1, lo + 1);
    const t = at - lo;
    out[i] = clamp01((data[lo] ?? 0) * (1 - t) + (data[hi] ?? 0) * t);
  }
  return out;
}

/** A repeatable 0..1 number for an integer `i` and a `seed` (no state, the same answer every time). */
export function hash01(i: number, seed = 1): number {
  let x = Math.imul((i | 0) ^ Math.imul(seed | 0, 0x9e3779b1), 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * The loudness of made-up speech at bar `i`: words of a few bars with short pauses between them, and phrases that swell
 * and fade. Deterministic for a seed, so a placeholder waveform looks the same on the server and in the browser.
 */
export function speechLevelAt(i: number, seed = 1): number {
  const phrase = 0.55 + 0.45 * Math.sin(i * 0.09 + seed * 1.7) * Math.sin(i * 0.031 + seed);
  const word = Math.abs(Math.sin(i * 0.47 + seed * 0.3));
  const pause = hash01(Math.floor(i / 7), seed) < 0.16 ? 0.18 : 1;
  const grain = 0.65 + 0.35 * hash01(i, seed + 11);
  return clamp01((0.12 + 0.88 * phrase * word * grain) * pause);
}

/** `count` bars of placeholder speech (see speechLevelAt). Use it while the real peaks load, or in a demo. */
export function seededPeaks(count: number, seed = 1): number[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => speechLevelAt(i, seed));
}

/** A speech-like level at time `t` (seconds), for a simulated live input: fast syllables inside slower phrases. */
export function speechLevel(t: number, seed = 1): number {
  const phrase = 0.5 + 0.5 * Math.sin(t * 0.9 + seed) * Math.sin(t * 0.37 + seed * 0.4) + 0.12;
  const syllable = 0.6 * Math.abs(Math.sin(t * 7.3 + seed)) + 0.4 * Math.abs(Math.sin(t * 11.1 + 0.8));
  return clamp01(Math.max(0, phrase) * (0.22 + 0.78 * syllable) * 1.1);
}

/**
 * Levels of raw samples (-1..1) in `count` buckets, scaled so the loudest bucket is 1. "rms" (default) is the loudness of
 * each bucket and keeps the shape of mastered music, whose peaks all touch the ceiling; "peak" is the loudest sample.
 * Several channels are merged by taking the louder one.
 */
export function peaksFromSamples(channels: readonly Float32Array[] | Float32Array, count: number, mode: "rms" | "peak" = "rms"): number[] {
  const list = Array.isArray(channels) ? channels : [channels as Float32Array];
  const len = list[0]?.length ?? 0;
  const n = Math.max(0, Math.floor(count));
  if (!len || !n) return [];
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const from = Math.floor((i * len) / n);
    const to = Math.max(from + 1, Math.floor(((i + 1) * len) / n));
    // Long buckets are sampled: 2,000 reads per bar is plenty.
    const stride = Math.max(1, Math.floor((to - from) / 2000));
    let best = 0;
    for (const ch of list) {
      let peak = 0;
      let sum = 0;
      let reads = 0;
      for (let j = from; j < to; j += stride) {
        const v = ch[j] ?? 0;
        if (Math.abs(v) > peak) peak = Math.abs(v);
        sum += v * v;
        reads++;
      }
      best = Math.max(best, mode === "peak" ? peak : Math.sqrt(sum / Math.max(1, reads)));
    }
    out[i] = best;
  }
  const max = Math.max(...out);
  return max > 0 ? out.map((v) => v / max) : out;
}

/** Levels of a decoded AudioBuffer (all channels); see peaksFromSamples for `mode`. */
export function peaksFromAudioBuffer(buffer: Pick<AudioBuffer, "numberOfChannels" | "getChannelData">, count: number, mode: "rms" | "peak" = "rms"): number[] {
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c));
  return peaksFromSamples(channels, count, mode);
}

/** "m:ss" (or "h:mm:ss" from an hour). Negative and missing values read as 0:00. */
export function formatTime(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

/** Spoken form of a position for aria-valuetext: "1 minute 5 seconds of 3 minutes 20 seconds". */
export function spokenTime(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const m = Math.floor(s / 60);
  const r = s % 60;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (!m) return part(r, "second");
  return r ? `${part(m, "minute")} ${part(r, "second")}` : part(m, "minute");
}

/** How many bars of `barWidth` + `barGap` fit in `width` px (the last bar needs no gap after it). */
export function barCountFor(width: number, barWidth: number, barGap: number): number {
  const step = Math.max(1, barWidth + barGap);
  return Math.max(0, Math.floor((width + barGap) / step));
}
