"use client";
/** @registry part-of="template-podcast" */
/*
 * Spelling a sound. A string like "mmmMMMmm" or "tk. tk." is both what is drawn and what is heard: every letter has a
 * voice, repeating it holds the sound, capitals are louder, and spaces and full stops are silence. No file is shipped.
 */

export type Voice = "hum" | "squeal" | "click" | "thud" | "hiss" | "rattle";

export interface Letter {
  /** Where it stands in the string. */
  i: number;
  /** Seconds from the start. */
  at: number;
  /** Seconds it sounds; 0 for a letter that is only air. */
  len: number;
  voice: Voice | null;
  /** 0 to 1. */
  loud: number;
  /** Hz, or the centre of the noise. */
  pitch: number;
}

const VOICES: Record<string, [Voice, number]> = {
  m: ["hum", 100], n: ["hum", 134], u: ["hum", 118], w: ["hum", 88], o: ["hum", 156], a: ["hum", 220], l: ["hum", 262], y: ["hum", 330],
  e: ["squeal", 1180], i: ["squeal", 1900],
  t: ["click", 3400], k: ["click", 1500], c: ["click", 2100], q: ["click", 1200], p: ["click", 900],
  b: ["thud", 84], d: ["thud", 128], g: ["thud", 190],
  s: ["hiss", 6200], f: ["hiss", 4200], h: ["hiss", 1700], x: ["hiss", 3300],
  r: ["rattle", 180], z: ["rattle", 110], j: ["rattle", 240], v: ["rattle", 90],
};
const HELD: Record<Voice, boolean> = { hum: true, squeal: true, hiss: true, rattle: true, click: false, thud: false };

export const MAX_NOISE = 32;

/** Every character of the noise with its moment. The same list drives the sound and the lights. */
export function spell(text: string): { letters: Letter[]; seconds: number } {
  const chars = [...text].slice(0, MAX_NOISE * 2);
  const letters: Letter[] = [];
  let at = 0;
  chars.forEach((c, i) => {
    const plain = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const v = VOICES[plain];
    if (!v) {
      letters.push({ i, at, len: 0, voice: null, loud: 0, pitch: 0 });
      at += c === "." || c === "," ? 0.26 : c === "…" ? 0.7 : c === " " ? 0.2 : c === "-" ? 0.09 : 0;
      return;
    }
    const [voice, pitch] = v;
    const len = HELD[voice] ? 0.15 : voice === "thud" ? 0.13 : 0.085;
    letters.push({ i, at, len, voice, loud: c !== c.toLowerCase() ? 1 : 0.5, pitch });
    at += len;
  });
  return { letters, seconds: at + 0.25 };
}

/** Is there anything in it to hear? */
export const sounds = (text: string) => spell(text).letters.some((l) => l.voice);

/** The letter that sounds at `t`, or -1 between two of them. */
export const letterAt = (letters: readonly Letter[], t: number) => letters.findIndex((l) => l.len > 0 && t >= l.at && t < l.at + l.len);

/* ── Finding the noise that is like yours ── */

const ALL: Voice[] = ["hum", "squeal", "click", "thud", "hiss", "rattle"];

function shape(text: string) {
  const { letters, seconds } = spell(text);
  const on = letters.filter((l) => l.voice);
  const total = on.reduce((n, l) => n + l.len, 0) || 1;
  // Short sounds are few seconds but most of what is heard, so they weigh by the hit, not by the time.
  const weigh = (l: Letter) => (HELD[l.voice!] ? l.len : 0.15);
  const sum = on.reduce((n, l) => n + weigh(l), 0) || 1;
  const share = ALL.map((v) => on.filter((l) => l.voice === v).reduce((n, l) => n + weigh(l), 0) / sum);
  // Runs of silence between sounds: "tk. tk." comes and goes, "mmmm" does not.
  let gaps = 0;
  for (let k = 1; k < on.length; k++) if (on[k]!.at - (on[k - 1]!.at + on[k - 1]!.len) > 0.15) gaps++;
  return { share, gaps: Math.min(1, gaps / 4), quiet: 1 - total / Math.max(total, seconds - 0.25), long: Math.min(1, on.length / 14) };
}

/** 0 to 1: how alike two spelled noises are, by what they are made of and how they come and go. */
export function alike(a: string, b: string): number {
  if (!sounds(a) || !sounds(b)) return 0;
  const x = shape(a);
  const y = shape(b);
  const dot = x.share.reduce((n, v, i) => n + v * y.share[i]!, 0);
  const size = (s: number[]) => Math.sqrt(s.reduce((n, v) => n + v * v, 0));
  const cos = dot / (size(x.share) * size(y.share));
  const rhythm = 1 - (Math.abs(x.gaps - y.gaps) * 0.6 + Math.abs(x.quiet - y.quiet) * 0.25 + Math.abs(x.long - y.long) * 0.15);
  // The same letters count too: "mmmm" is closer to a hum than to a foghorn, although both are low and long.
  const p = [...a.toLowerCase()].filter((c) => VOICES[c]);
  const q = [...b.toLowerCase()].filter((c) => VOICES[c]);
  const share = [...new Set([...p, ...q])].reduce((n, c) => n + Math.min(p.filter((x) => x === c).length / p.length || 0, q.filter((x) => x === c).length / q.length || 0), 0);
  return 0.72 * cos * (0.62 + 0.38 * rhythm) + 0.28 * share;
}

/** Spelled like a noise rather than a word: a letter three times over, or nothing a word could be made of. */
export const looksLikeNoise = (text: string) => /(\p{L})\1\1/iu.test(text) || (/\p{L}/u.test(text) && !/[aeiouy]/i.test(text)) || /\p{L}[.\s-]+\p{L}{1,2}[.\s-]+\p{L}{1,2}\b/u.test(text);

/* ── Making it audible ── */

/** Noise that is the same every time. */
function white(seed: number) {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return s / 2147483648;
  };
}

/** Adds the noise to `mix`, starting at `from` seconds. */
export function playInto(mix: Float32Array, rate: number, text: string, from: number, gain = 1) {
  const { letters } = spell(text);
  const rnd = white(7);
  let phase = 0;
  for (let k = 0; k < letters.length; k++) {
    const l = letters[k]!;
    if (!l.voice) continue;
    const before = letters[k - 1];
    const after = letters[k + 1];
    // The same letter again carries on without a new start, and the loudness slides from one to the next.
    const joined = before?.voice === l.voice && HELD[l.voice];
    const carries = after?.voice === l.voice && HELD[l.voice];
    const start = Math.round((from + l.at) * rate);
    const tail = l.voice === "thud" ? 0.16 : l.voice === "click" ? 0.03 : 0;
    const n = Math.round((l.len + tail) * rate);
    let low = 0;
    let band = 0;
    const f = (2 * Math.PI * l.pitch) / rate;
    const partials = Math.floor(Math.min(3200, rate / 2.2) / l.pitch);
    for (let i = 0; i < n && start + i < mix.length; i++) {
      const t = i / rate;
      const p = Math.min(1, t / l.len);
      const loud = joined ? before!.loud + (l.loud - before!.loud) * Math.min(1, p * 2) : l.loud;
      const edge = Math.min(1, joined ? 1 : t / (HELD[l.voice] ? 0.02 : 0.004)) * Math.min(1, carries ? 1 : (n - i) / (0.018 * rate));
      let v = 0;
      if (l.voice === "hum") {
        phase += f;
        v = 0.62 * Math.sin(phase) + 0.42 * Math.sin(2 * phase) + 0.2 * Math.sin(3 * phase) + 0.1 * Math.sin(5 * phase);
      } else if (l.voice === "squeal") {
        phase += f * (1 + 0.012 * Math.sin(2 * Math.PI * 6 * (l.at + t)));
        // Our ears are sharpest here, so it is quieter than it looks beside a hum.
        v = 0.2 * Math.sin(phase) + 0.05 * Math.sin(2 * phase);
      } else if (l.voice === "rattle") {
        phase += f;
        // A saw from its harmonics, so it buzzes without the grit of the ones that don't fit.
        let saw = 0;
        for (let h = 1; h <= partials; h++) saw += (Math.sin(h * phase) / h) * (1 - h / (partials + 1));
        v = saw * 0.42 * (l.pitch > 150 ? 0.35 + 0.65 * Math.max(0, Math.sign(Math.sin(2 * Math.PI * 24 * (l.at + t)))) : 1);
      } else if (l.voice === "hiss") {
        const w = rnd();
        const c = Math.min(1, (2 * Math.PI * l.pitch) / rate);
        low += c * (w - low - band * 0.4);
        band += c * low;
        v = (l.pitch > 3000 ? w - low * 0.6 : low) * 0.45;
      } else if (l.voice === "click") {
        v = (Math.sin(f * i) * 0.6 + rnd() * 0.5) * Math.exp(-t / 0.014) * 1.9;
      } else {
        const drop = 1 + 1.4 * Math.exp(-t / 0.02);
        phase += f * drop;
        v = Math.sin(phase) * Math.exp(-t / 0.07) * 1.05 + rnd() * 0.25 * Math.exp(-t / 0.006);
      }
      mix[start + i] = mix[start + i]! + v * loud * edge * gain;
    }
  }
}

/** A WAV from samples, as an address an audio element can play. */
export function toUrl(mix: Float32Array, rate: number): string {
  const head = new DataView(new ArrayBuffer(44));
  const text = (at: number, s: string) => [...s].forEach((c, i) => head.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  head.setUint32(4, 36 + mix.length * 2, true);
  text(8, "WAVEfmt ");
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, rate, true);
  head.setUint32(28, rate * 2, true);
  head.setUint16(32, 2, true);
  head.setUint16(34, 16, true);
  text(36, "data");
  head.setUint32(40, mix.length * 2, true);
  const pcm = new Int16Array(mix.length);
  for (let i = 0; i < mix.length; i++) pcm[i] = Math.max(-1, Math.min(1, mix[i]! * 0.6)) * 32767;
  return URL.createObjectURL(new Blob([head.buffer as ArrayBuffer, pcm], { type: "audio/wav" }));
}

export function noiseUrl(text: string): string {
  const rate = 22050;
  const mix = new Float32Array(Math.ceil((spell(text).seconds + 0.1) * rate));
  playInto(mix, rate, text, 0);
  return toUrl(mix, rate);
}
