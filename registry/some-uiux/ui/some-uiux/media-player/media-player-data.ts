/**
 * Types and the sample practice pack for the Media Player. The sample tracks are made in the browser on first play
 * (16-bit mono WAV, 22.05 kHz) so the preview needs no audio files: a drone, a click track, a ladder of fifths and a
 * tuning tone. Replace them with real URLs in `src`.
 */

export interface MediaTrack {
  id: string;
  title: string;
  /** A second line: the artist, the show or the lesson. */
  byline?: string;
  /**
   * An audio URL, or a loader that returns one (called on first play of the track, then cached by you). The sample
   * tracks use loaders that synthesize audio.
   */
  src: string | (() => Promise<string> | string);
  /** Seconds, shown in the list before the file has loaded. */
  duration?: number;
  /** Cover image URL. Without it a pattern in `hue` is drawn. */
  cover?: string;
  /** Any CSS colour for the drawn cover and the playing bars. */
  hue?: string;
}

const RATE = 22050;

function wavUrl(seconds: number, sample: (t: number) => number): string {
  const n = Math.round(seconds * RATE);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const text = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    // A 40ms fade at both ends so loops and track changes never click.
    const edge = Math.min(1, t / 0.04, (seconds - t) / 0.04);
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample(t) * edge)) * 0x7fff, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

const TAU = Math.PI * 2;
const cache = new Map<string, string>();
/** Synthesizes once per page and reuses the blob URL after that. */
const synth = (id: string, seconds: number, sample: (t: number) => number) => () => {
  let url = cache.get(id);
  if (!url) {
    url = wavUrl(seconds, sample);
    cache.set(id, url);
  }
  return url;
};

/** A soft pluck: quick attack, exponential decay. */
const pluck = (t: number, len: number) => (t < 0 || t > len ? 0 : Math.min(1, t / 0.01) * Math.exp(-t * 3.2));

export const SAMPLE_PACK = "Practice pack, week 3";

export const SAMPLE_TRACKS: MediaTrack[] = [
  {
    id: "drone",
    title: "Drone on D",
    byline: "Hold long tones against it",
    duration: 32,
    hue: "var(--chart-1, oklch(0.585 0.2 277))",
    src: synth("drone", 32, (t) => {
      const swell = 0.75 + 0.25 * Math.sin(TAU * 0.12 * t);
      return 0.16 * swell * (Math.sin(TAU * 146.83 * t) + 0.6 * Math.sin(TAU * 220 * t) + 0.35 * Math.sin(TAU * 293.66 * t));
    }),
  },
  {
    id: "click",
    title: "Click at 84",
    byline: "Four beats, the first one higher",
    duration: 20,
    hue: "var(--chart-3, oklch(0.66 0.14 160))",
    src: synth("click", 20, (t) => {
      const beat = 60 / 84;
      const k = Math.floor(t / beat);
      const dt = t - k * beat;
      const f = k % 4 === 0 ? 1568 : 1046.5;
      return dt < 0.05 ? 0.5 * Math.sin(TAU * f * dt) * Math.exp(-dt * 90) : 0;
    }),
  },
  {
    id: "fifths",
    title: "Ladder of fifths",
    byline: "Sing each step back before the next",
    duration: 27,
    hue: "var(--chart-4, oklch(0.74 0.15 75))",
    src: synth("fifths", 27, (t) => {
      const step = 1.5;
      const k = Math.floor(t / step);
      const f = 130.81 * Math.pow(1.5, k % 6) / Math.pow(2, Math.floor((k % 6) / 2));
      const dt = t - k * step;
      return 0.32 * pluck(dt, step) * (Math.sin(TAU * f * dt) + 0.3 * Math.sin(TAU * 2 * f * dt));
    }),
  },
  {
    id: "tuning",
    title: "Tuning note, A",
    byline: "440 Hz with a slow wobble",
    duration: 12,
    hue: "var(--chart-5, oklch(0.62 0.19 20))",
    src: synth("tuning", 12, (t) => 0.3 * Math.sin(TAU * 440 * t + 0.6 * Math.sin(TAU * 4.5 * t))),
  },
];

export const clock = (s: number) => {
  const v = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};
