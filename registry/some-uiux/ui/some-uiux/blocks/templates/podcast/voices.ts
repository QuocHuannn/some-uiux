"use client";
/** @registry part-of="template-podcast" */
/*
 * The demo has no recordings, so its hosts play their lines: one soft note for every word, in the instrument of whoever
 * says it. Chapters, transcript and waveform all come from the same timing, so they agree to the second. Your own
 * episodes have a file, and none of this runs.
 */
import { playInto, spell, toUrl } from "./noise";
import type { Episode, Host, Line } from "./podcast-utils";

/** Syllables, near enough: groups of vowels, and at least one. */
export const syllables = (word: string) =>
  Math.max(1, (word.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length);

interface Note {
  /** Seconds from the start of the line. */
  at: number;
  /** Seconds until the word is over. The note rings a little longer. */
  len: number;
  /** Steps of a five-note scale away from the host's own note. */
  step: number;
  /** 0 to 1. */
  loud: number;
}

const SYLLABLE = 0.172;

/** Turns round at the ends of its range, so it never sits on one note. */
const wander = (step: number, by: number) => (step + by > 4 || step + by < -2 ? step - by : step + by);

/** A spoken line as notes, with the pauses a comma and a full stop take. */
export function notes(text: string): { notes: Note[]; seconds: number } {
  const out: Note[] = [];
  let at = 0;
  let step = 1;
  for (const word of text.split(/\s+/)) {
    const n = syllables(word);
    let h = 0;
    for (const c of word) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const len = SYLLABLE * (0.94 * (n - 1) + 1.12);
    // The tune wanders with the words, comes home at a full stop and goes up at a question.
    step = /[.!]["”’]?$/.test(word) ? 0 : /\?["”’]?$/.test(word) ? 4 : wander(step, [-2, -1, 1, 1, 2][h % 5]!);
    out.push({ at, len, step, loud: word.replace(/[^\p{L}\p{N}]/gu, "").length > 3 ? 1 : 0.6 });
    at += len + (/[.!?]["”’]?$/.test(word) ? 0.36 : /[,:;]$/.test(word) ? 0.2 : 0.035);
  }
  return { notes: out, seconds: at };
}

export const lineSeconds = (l: Line) => (l.noise ? spell(l.text).seconds + 0.5 : notes(l.text).seconds) + 0.3;

/** Harmonic, how loud, and seconds until it has faded to a third. */
const INSTRUMENTS: Record<NonNullable<Host["plays"]>, [number, number, number][]> = {
  piano: [[1, 1, 0.42], [2, 0.42, 0.26], [3, 0.16, 0.16], [4, 0.07, 0.1]],
  wood: [[1, 1, 0.3], [2, 0.3, 0.16], [4, 0.24, 0.07]],
};
/** Whole tone, whole tone, minor third, whole tone, minor third: any two of these sound well together. */
const SCALE = [0, 2, 4, 7, 9];
const semitones = (step: number) => SCALE[((step % 5) + 5) % 5]! + 12 * Math.floor(step / 5);

const RING = 0.75;
function strike(plays: NonNullable<Host["plays"]>, hz: number, rate: number): Float32Array {
  const n = Math.round(RING * rate);
  const out = new Float32Array(n);
  for (const [k, loud, fade] of INSTRUMENTS[plays])
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      // Struck with felt: in over 8 ms, and gone by the end.
      const edge = t < 0.008 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.008) : Math.min(1, (n - i) / (0.08 * rate));
      out[i] = out[i]! + Math.sin(2 * Math.PI * hz * k * t) * loud * Math.exp(-t / fade) * edge;
    }
  return out;
}

const rest = () => new Promise<void>((r) => setTimeout(r));

export async function episodeUrl(ep: Episode, hosts: readonly Host[], rate = 22050): Promise<string> {
  const mix = new Float32Array(Math.ceil(ep.seconds * rate));
  const struck = new Map<string, Float32Array>();
  let since = performance.now();
  for (const l of ep.lines) {
    if (l.noise) playInto(mix, rate, l.text, l.start + 0.15, 0.85);
    else {
      const host = hosts.find((h) => h.id === l.who);
      const plays = host?.plays ?? "piano";
      const own = host?.note ?? 330;
      for (const x of notes(l.text).notes) {
        const key = `${plays}${own}/${x.step}`;
        const sound = struck.get(key) ?? strike(plays, own * 2 ** (semitones(x.step) / 12), rate);
        struck.set(key, sound);
        const from = Math.round((l.start + x.at) * rate);
        const end = Math.min(sound.length, mix.length - from);
        for (let i = 0; i < end; i++) mix[from + i] = mix[from + i]! + sound[i]! * x.loud * 0.3;
      }
    }
    if (performance.now() - since > 20) {
      await rest();
      since = performance.now();
    }
  }
  return toUrl(mix, rate);
}

/** How loud the episode is over time, worked out from the words, so the waveform is there before the sound is. */
export function episodePeaks(ep: Episode, count = 220): number[] {
  const out = new Array<number>(count).fill(0.04);
  const mark = (at: number, len: number, loud: number) => {
    const a = Math.floor((at / ep.seconds) * count);
    const b = Math.min(count - 1, Math.floor(((at + len) / ep.seconds) * count));
    for (let i = a; i <= b; i++) out[i] = Math.max(out[i]!, loud);
  };
  for (const l of ep.lines)
    if (l.noise) for (const x of spell(l.text).letters) {
        if (x.voice) mark(l.start + 0.15 + x.at, x.len, 0.45 + x.loud * 0.55);
      }
    else for (const [i, x] of notes(l.text).notes.entries()) mark(l.start + x.at, x.len, (0.3 + 0.32 * x.loud) * (0.8 + 0.2 * Math.sin(i * 2.3 + l.start)));
  return out;
}
