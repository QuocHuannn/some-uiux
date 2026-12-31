/*
 * The sounds and the one player behind them. Every sound is a short list of notes built with Web Audio: there are no
 * audio files to load. `scheduleUiSound` writes a sound into any audio context, so the same code plays live and renders
 * offline for a picture or a test.
 */

export const UI_SOUNDS = ["tap", "on", "off", "open", "close", "tick", "success", "error", "notify"] as const;
export type UiSoundName = (typeof UI_SOUNDS)[number];

export interface UiSoundNote {
  /** Seconds after the start of the sound. Default 0. */
  at?: number;
  /** Pitch in Hz; for noise, the middle of the band that is let through. */
  hz: number;
  /** Pitch at the end of the note. Default the same as `hz`. */
  to?: number;
  /** Default "sine". "noise" is a soft click or breath. */
  wave?: "sine" | "triangle" | "noise";
  /** Loudest point, 0 to 1. Keep the notes that overlap under 1 in all. */
  peak: number;
  /** Seconds to reach the peak. At least 0.002, so the start never clicks. Default 0.004. */
  attack?: number;
  /** Seconds the whole note takes, fade included. */
  length: number;
}
export type UiSoundRecipe = readonly UiSoundNote[];

/** One soft mallet for the whole family: a sine, and two octaves over it a short knock of the same stroke. */
const strike = (hz: number, at: number, peak: number, length: number): UiSoundNote[] => [
  { at, hz, peak, length },
  { at, hz: hz * 4, peak: peak * 0.16, attack: 0.002, length: 0.045 },
];

/**
 * One family, tuned to D: the same mallet, the same grain. Rising means on, open or done; falling means off, closed or
 * wrong, and only "wrong" leaves the key. "off" is "on" backwards, and "notify" is "on" an octave up, as a bell.
 */
export const UI_SOUND_RECIPES: Record<UiSoundName, UiSoundRecipe> = {
  tap: [
    { hz: 1900, wave: "noise", peak: 0.16, attack: 0.002, length: 0.016 },
    { hz: 587.33, to: 440, peak: 0.36, attack: 0.003, length: 0.07 },
  ],
  on: [...strike(440, 0, 0.24, 0.09), ...strike(587.33, 0.06, 0.26, 0.15)],
  off: [...strike(587.33, 0, 0.24, 0.09), ...strike(440, 0.06, 0.28, 0.14)],
  open: [
    { hz: 440, to: 660, peak: 0.28, attack: 0.01, length: 0.15 },
    { hz: 900, to: 2200, wave: "noise", peak: 0.08, attack: 0.03, length: 0.13 },
  ],
  close: [
    { hz: 660, to: 440, peak: 0.27, attack: 0.008, length: 0.14 },
    { hz: 2000, to: 800, wave: "noise", peak: 0.07, attack: 0.012, length: 0.11 },
  ],
  tick: [
    { hz: 2200, wave: "noise", peak: 0.12, attack: 0.002, length: 0.012 },
    { hz: 1174.66, peak: 0.22, attack: 0.002, length: 0.034 },
  ],
  success: [...strike(440, 0, 0.17, 0.18), ...strike(587.33, 0.085, 0.17, 0.22), ...strike(880, 0.17, 0.18, 0.34)],
  error: [
    { hz: 349.23, wave: "triangle", peak: 0.3, attack: 0.006, length: 0.13 },
    { hz: 698.46, peak: 0.08, attack: 0.004, length: 0.07 },
    { at: 0.12, hz: 277.18, wave: "triangle", peak: 0.36, attack: 0.006, length: 0.24 },
    { at: 0.12, hz: 554.37, peak: 0.12, attack: 0.004, length: 0.12 },
  ],
  notify: [
    { hz: 880, peak: 0.13, length: 0.32 },
    { hz: 2428, peak: 0.02, length: 0.12 },
    { at: 0.12, hz: 1174.66, peak: 0.13, length: 0.45 },
    { at: 0.12, hz: 3242, peak: 0.018, length: 0.14 },
  ],
};

/** How long a recipe lasts, in seconds. */
export const uiSoundLength = (recipe: UiSoundRecipe) => recipe.reduce((end, n) => Math.max(end, (n.at ?? 0) + n.length), 0);

/* ── Notes ── */

const noise = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Half a second of noise, the same every time (a fixed seed), made once per context. */
function noiseOf(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noise.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate / 2), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 20270101;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    noise.set(ctx, buffer);
  }
  return buffer;
}

/** Write a sound into `ctx`, starting at `at` (context time). Returns when it ends. Every note starts and ends at zero. */
export function scheduleUiSound(ctx: BaseAudioContext, out: AudioNode, recipe: UiSoundRecipe, at: number): number {
  let end = at;
  for (const note of recipe) {
    const start = at + (note.at ?? 0);
    const attack = Math.max(0.002, note.attack ?? 0.004);
    const stop = start + Math.max(note.length, attack + 0.006);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(note.peak, start + attack);
    // An exponential fall never reaches zero, so the last 3 ms are a straight line down.
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, note.peak * 0.004), stop - 0.003);
    gain.gain.linearRampToValueAtTime(0, stop);
    gain.connect(out);
    const glide = (p: AudioParam) => {
      p.setValueAtTime(note.hz, start);
      if (note.to) p.exponentialRampToValueAtTime(note.to, stop);
    };
    let source: AudioScheduledSourceNode;
    const extra: AudioNode[] = [gain];
    if (note.wave === "noise") {
      const from = ctx.createBufferSource();
      from.buffer = noiseOf(ctx);
      from.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 0.9;
      glide(band.frequency);
      from.connect(band).connect(gain);
      extra.push(band);
      source = from;
    } else {
      const osc = ctx.createOscillator();
      osc.type = note.wave ?? "sine";
      glide(osc.frequency);
      osc.connect(gain);
      source = osc;
    }
    source.onended = () => {
      source.disconnect();
      extra.forEach((n) => n.disconnect());
    };
    source.start(start);
    source.stop(stop + 0.002);
    end = Math.max(end, stop);
  }
  return end;
}

/** The samples of a sound at full volume, rendered without playing it: for a picture of it, or a test. Null where the browser cannot. */
export async function renderUiSound(recipe: UiSoundRecipe, sampleRate = 44100): Promise<Float32Array | null> {
  if (typeof OfflineAudioContext === "undefined") return null;
  const ctx = new OfflineAudioContext(1, Math.ceil((uiSoundLength(recipe) + 0.01) * sampleRate), sampleRate);
  scheduleUiSound(ctx, ctx.destination, recipe, 0);
  return (await ctx.startRendering()).getChannelData(0);
}

/* ── Player: one audio context for the page ── */

/** Sounds at once, at most. The oldest fades out, so a burst of presses never adds up past full scale. */
const VOICES = 3;
/** The same sound again within this many ms is dropped. */
const GAP = { tick: 28, other: 55 };
/** With nothing playing for this long the audio hardware is let go. */
const IDLE_MS = 2500;
/** A sound that could not start within this many ms of the press would only confuse. */
const LATE_MS = 220;

interface Voice {
  gain: GainNode;
  end: number;
}

let ctx: AudioContext | null = null;
let voices: Voice[] = [];
let idle: ReturnType<typeof setTimeout> | undefined;
let users = 0;
let touched = false;
const lastAt = new Map<string, number>();

/** Whether the person has pressed anything on this page yet. Browsers keep a page silent until then, and so do we. */
const hasPressed = () => navigator.userActivation?.hasBeenActive ?? touched;
/** For browsers that cannot say: called on the first press. */
export const notePress = () => void (touched = true);

/** Let the hardware go once the last sound is over and nothing followed it. Stopped any earlier, its rest would play on the next press. */
function rest(c: AudioContext) {
  clearTimeout(idle);
  const left = Math.max(0, ...voices.map((v) => v.end - c.currentTime));
  idle = setTimeout(() => void c.suspend().catch(() => undefined), left * 1000 + IDLE_MS);
}

function wake(): AudioContext | null {
  if (typeof window === "undefined" || typeof window.AudioContext !== "function" || !hasPressed()) return null;
  try {
    ctx ??= new window.AudioContext({ latencyHint: "interactive" });
    return ctx;
  } catch {
    // No audio here (a policy, no device): the page works without it.
    return null;
  }
}

/** Start the audio hardware a moment early, on the way down of a press, so its sound is not late. */
export function warmUiSounds() {
  const c = wake();
  if (!c) return;
  if (c.state !== "running") void c.resume().catch(() => undefined);
  rest(c);
}

/** Play a sound. False when it was dropped: no press yet, a hidden tab, or the same sound a moment ago. */
export function playUiSound(name: string, recipe: UiSoundRecipe, { volume = 0.5, background = false }: { volume?: number; background?: boolean } = {}): boolean {
  if (volume <= 0 || recipe.length === 0) return false;
  if (typeof document === "undefined" || (document.hidden && !background)) return false;
  const now = performance.now();
  if (now - (lastAt.get(name) ?? -Infinity) < (name === "tick" ? GAP.tick : GAP.other)) return false;
  const c = wake();
  if (!c) return false;
  lastAt.set(name, now);
  const start = () => {
    const t = c.currentTime + 0.004;
    voices = voices.filter((v) => v.end > t);
    while (voices.length >= VOICES) {
      const old = voices.shift()!;
      old.gain.gain.setTargetAtTime(0, t, 0.006);
    }
    const gain = c.createGain();
    // Hearing is not linear: the square makes half the slider sound like half.
    gain.gain.value = Math.min(1, volume) ** 2;
    gain.connect(c.destination);
    const end = scheduleUiSound(c, gain, recipe, t);
    voices.push({ gain, end });
    setTimeout(() => gain.disconnect(), (end - t) * 1000 + 200);
    rest(c);
  };
  if (c.state === "running") start();
  else
    void c
      .resume()
      .then(() => c.state === "running" && performance.now() - now < LATE_MS && start())
      .catch(() => undefined);
  return true;
}

/** Hold the player for as long as something on the page may use it. The last one to leave closes it. */
export function holdUiSounds(): () => void {
  users++;
  return () => {
    if (--users > 0) return;
    clearTimeout(idle);
    void ctx?.close().catch(() => undefined);
    ctx = null;
    voices = [];
  };
}
