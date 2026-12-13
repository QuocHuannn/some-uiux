/** One Web Audio graph per audio element: element -> gain -> analyser -> speakers. An element can be routed only once, so the level and the crossfade share this. */
export interface AudioNode3 {
  ctx: AudioContext;
  gain: GainNode;
  analyser: AnalyserNode;
}

let ctx: AudioContext | null = null;
const graphs = new WeakMap<HTMLAudioElement, AudioNode3>();

/** The shared context, created on first use (after a user gesture, or suspended until resumed). */
export function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function routeAudio(el: HTMLAudioElement): AudioNode3 | null {
  const hit = graphs.get(el);
  if (hit) return hit;
  const c = audioContext();
  if (!c) return null;
  const source = c.createMediaElementSource(el);
  const gain = c.createGain();
  const analyser = c.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.7;
  source.connect(gain);
  gain.connect(analyser);
  analyser.connect(c.destination);
  const node = { ctx: c, gain, analyser };
  graphs.set(el, node);
  return node;
}
