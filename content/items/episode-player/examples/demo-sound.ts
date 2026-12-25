/* The sound in these examples is made in the browser when Play is first pressed: no file is shipped or fetched. */

/** 16-bit mono WAV header for `bytes` of samples. */
function wavHeader(bytes: number, rate: number): ArrayBuffer {
  const v = new DataView(new ArrayBuffer(44));
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + bytes, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, bytes, true);
  return v.buffer;
}

function pcm(samples: Float32Array, gain: number): Int16Array<ArrayBuffer> {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) out[i] = Math.max(-1, Math.min(1, samples[i]! * gain)) * 32767;
  return out;
}

const breathe = () => new Promise<void>((r) => setTimeout(r));

export interface Note {
  /** Seconds. */
  at: number;
  /** 69 is the A above middle C. */
  pitch: number;
  /** 0 to 1. */
  loud?: number;
  /** Seconds until it has mostly died away. */
  ring?: number;
}

/** Soft struck notes, as a WAV. Works in slices so the page stays responsive. */
export async function renderNotes(notes: readonly Note[], seconds: number, rate = 16000): Promise<string> {
  const mix = new Float32Array(seconds * rate);
  let since = performance.now();
  for (const { at, pitch, loud = 0.6, ring = 2 } of notes) {
    const w = (2 * Math.PI * 440 * 2 ** ((pitch - 69) / 12)) / rate;
    const from = Math.round(at * rate);
    const len = Math.min(mix.length - from, Math.round(ring * 2.6 * rate));
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      const body = Math.exp(-t / (ring * 0.6));
      const bell = Math.exp(-t / 0.18);
      const edge = Math.min(1, t / 0.006) * Math.min(1, (len - i) / 400);
      mix[from + i] = mix[from + i]! + loud * edge * (body * (Math.sin(w * i) + 0.22 * Math.sin(2 * w * i)) + bell * 0.16 * Math.sin(4 * w * i));
    }
    if (performance.now() - since > 24) {
      await breathe();
      since = performance.now();
    }
  }
  const data = pcm(mix, 0.3);
  return URL.createObjectURL(new Blob([wavHeader(data.byteLength, rate), data], { type: "audio/wav" }));
}

/** How loud the notes are over time, from the notes themselves, so the waveform is there before the sound is. */
export function notePeaks(notes: readonly Note[], seconds: number, count = 240): number[] {
  const out = new Array<number>(count).fill(0);
  for (const { at, loud = 0.6, ring = 2 } of notes)
    for (let i = Math.max(0, Math.floor((at / seconds) * count)); i < count; i++) {
      const t = Math.max(0, (i / count) * seconds - at);
      if (t > ring * 2.6) break;
      out[i] = out[i]! + loud * Math.exp(-t / (ring * 0.6));
    }
  const top = Math.max(...out);
  return out.map((v) => Math.sqrt(v / top));
}

/** A tone whose pitch follows `hz(t)` and loudness `loud(t)`, as a WAV. */
export async function renderTone(hz: (t: number) => number, loud: (t: number) => number, seconds: number, rate = 16000): Promise<string> {
  const mix = new Float32Array(seconds * rate);
  let phase = 0;
  for (let i = 0; i < mix.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * hz(t)) / rate;
    mix[i] = loud(t) * (Math.sin(phase) + 0.35 * Math.sin(phase * 1.5) + 0.18 * Math.sin(phase * 2));
    if (i % 160000 === 159999) await breathe();
  }
  const data = pcm(mix, 0.3);
  return URL.createObjectURL(new Blob([wavHeader(data.byteLength, rate), data], { type: "audio/wav" }));
}

export interface Weather {
  /** Seconds this lasts, a multiple of 20. */
  seconds: number;
  /** 0 to 1: how hard it rains. */
  rain: number;
  /** 0 to 1: how loud the thunder rolls. */
  thunder?: number;
}

/** Hours of rain from a few 20-second pieces: each piece is made once and the file repeats it. */
export async function renderRain(parts: readonly Weather[], rate = 11025): Promise<string> {
  const chunks: BlobPart[] = [];
  let bytes = 0;
  for (const [k, { seconds, rain, thunder = 0 }] of parts.entries()) {
    const n = 20 * rate;
    const over = rate;
    const raw = new Float32Array(n + over);
    let seed = 7 + k * 101;
    const noise = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      return seed / 2147483648;
    };
    let low = 0;
    let rumble = 0;
    let drop = 0;
    for (let i = 0; i < raw.length; i++) {
      const white = noise();
      low += (white - low) * 0.42;
      rumble += (white - rumble) * 0.012;
      // Single drops on the sill: more of them in light rain, where you can tell them apart.
      if (noise() > 1 - 0.0016) drop = 0.5 + Math.abs(noise()) * 0.5;
      drop *= 0.985;
      const roll = thunder * Math.max(0, Math.sin((Math.PI * ((i / rate) % 20)) / 9)) ** 2 * ((i / rate) % 20 < 9 ? 1 : 0);
      raw[i] = low * 0.5 * rain + white * drop * 0.3 + rumble * 7 * roll;
    }
    // The last second fades into the first, so the piece repeats without a seam.
    const loop = raw.slice(0, n);
    for (let i = 0; i < over; i++) loop[i] = raw[i]! * Math.sqrt(i / over) + raw[n + i]! * Math.sqrt(1 - i / over);
    const piece = new Blob([pcm(loop, 0.7)]);
    for (let s = 0; s < seconds; s += 20) chunks.push(piece);
    bytes += (seconds / 20) * piece.size;
    await breathe();
  }
  return URL.createObjectURL(new Blob([wavHeader(bytes, rate), ...chunks], { type: "audio/wav" }));
}
