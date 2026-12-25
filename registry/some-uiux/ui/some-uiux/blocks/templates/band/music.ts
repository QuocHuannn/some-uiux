"use client";
/** @registry part-of="template-band" */
/*
 * The record, played by the browser: songs written as text, four instruments made of oscillators, noise and a plucked
 * string, and a small mixing desk with one channel per player. Nothing is downloaded. `scheduleStep` takes any audio
 * context, so the same song can be rendered offline.
 *
 * A melody is written as `note:length` in sixteenths, bars split by |. `e4:8!` is picked again on every sixteenth, `r:4`
 * is a rest.
 */

export type Part = "drums" | "bass" | "guitar" | "organ";
export const PARTS: readonly Part[] = ["drums", "bass", "guitar", "organ"];

/** One bar of drums: sixteen characters a line. x a hit, o a soft one, . nothing. */
export interface Beat {
  kick?: string;
  snare?: string;
  /** A stick on the rim. */
  rim?: string;
  hat?: string;
  tom?: string;
  crash?: string;
}
export interface Section {
  /** One chord a bar, such as "Em", "C", "B7". The section lasts as long as this list. */
  chords: string;
  /** Beats in turn, by name in `Song.beats`. */
  drums?: string;
  /** Steps of the chord on each eighth: 1 3 5 8, a dash to hold, a dot to rest. */
  bass?: string;
  guitar?: string;
  /** A melody, or a chord pattern of sixteen: x short, = held, . nothing. */
  organ?: string;
}
export interface Song {
  id: string;
  title: string;
  /** A line from the sleeve. */
  note: string;
  bpm: number;
  beats: Record<string, Beat>;
  sections: Record<string, Section>;
  /** The order the sections are played in. */
  form: string;
}

/* ── Reading a song ── */

const NAMES: Record<string, number> = { c: 0, "c#": 1, d: 2, "d#": 3, e: 4, f: 5, "f#": 6, g: 7, "g#": 8, a: 9, "a#": 10, b: 11 };
export function midiOf(note: string): number {
  const m = /^([a-g]#?)(-?\d)$/.exec(note);
  const step = m ? NAMES[m[1]!] : undefined;
  if (!m || step === undefined) throw new Error(`not a note: ${note}`);
  return step + (Number(m[2]) + 1) * 12;
}
/** Root (0 to 11) and the steps above it. */
export function chordOf(name: string): { root: number; notes: number[] } {
  const m = /^([A-G]#?)(m?)(7?)$/.exec(name);
  if (!m) throw new Error(`not a chord: ${name}`);
  return { root: NAMES[m[1]!.toLowerCase()]!, notes: [0, m[2] ? 3 : 4, 7, ...(m[3] ? [10] : [])] };
}

export interface Hit {
  part: Part;
  kind: "kick" | "snare" | "rim" | "hat" | "tom" | "crash" | "note";
  midi: number;
  /** In sixteenths. */
  length: number;
  level: number;
}

const ROWS = ["kick", "snare", "rim", "hat", "tom", "crash"] as const;

/** Every sound of a song by the sixteenth it starts on. */
export function readSong(song: Song): Hit[][] {
  const out: Hit[][] = [];
  for (const name of song.form.split(" ")) {
    const s = song.sections[name];
    if (!s) throw new Error(`${song.id}: no section ${name}`);
    const chords = s.chords.split(" ").map(chordOf);
    const from = out.length;
    for (let i = 0; i < chords.length * 16; i++) out.push([]);
    const melody = (text: string, part: Part, level: number) => {
      const bars = text.split("|");
      for (let b = 0; b < chords.length; b++) {
        let at = 0;
        for (const word of bars[b % bars.length]!.trim().split(/\s+/)) {
          const [note = "r", rest = "4"] = word.split(":");
          const length = parseInt(rest, 10);
          if (note !== "r") {
            const midi = midiOf(note);
            if (rest.endsWith("!")) for (let i = 0; i < length; i++) out[from + b * 16 + at + i]?.push({ part, kind: "note", midi, length: 1, level: level * (i ? (i % 2 ? 0.62 : 0.8) : 1) });
            else out[from + b * 16 + at]?.push({ part, kind: "note", midi, length, level });
          }
          at += length;
        }
        if (at !== 16) throw new Error(`${song.id} ${name}: bar ${b + 1} of ${part} has ${at} sixteenths`);
      }
    };
    chords.forEach((chord, b) => {
      const at = from + b * 16;
      const beats = s.drums?.split(" ");
      const beat = beats && song.beats[beats[b % beats.length]!];
      if (beat) for (const row of ROWS) [...(beat[row] ?? "")].forEach((c, i) => c !== "." && out[at + i]?.push({ part: "drums", kind: row, midi: 0, length: 1, level: c === "x" ? 1 : 0.45 }));
      if (s.bass) {
        const line = s.bass.split("|");
        const steps = [...line[b % line.length]!.replace(/\s/g, "")];
        steps.forEach((c, i) => {
          if (c === "." || c === "-") return;
          const up = { "1": 0, "3": chord.notes[1]!, "5": 7, "6": 9, "7": 10, "8": 12 }[c] ?? 0;
          let length = 2;
          while (steps[i + length / 2] === "-") length += 2;
          // Between E1 and D#2, where a bass sits.
          out[at + i * 2]?.push({ part: "bass", kind: "note", midi: 28 + ((chord.root + 8) % 12) + up, length, level: i % 4 ? 0.82 : 1 });
        });
      }
      if (s.organ && /^[x=.]+$/.test(s.organ)) {
        const steps = [...s.organ];
        steps.forEach((c, i) => {
          if (c === "." || (c === "=" && steps[i - 1] === "=")) return;
          let length = 1.2;
          if (c === "=") while (steps[i + Math.ceil(length)] === "=" && length < 16) length++;
          // The notes of the chord, folded into one octave above middle C so the hands stay put.
          for (const n of chord.notes) out[at + i]?.push({ part: "organ", kind: "note", midi: 60 + ((chord.root + n) % 12), length, level: 0.5 });
        });
      }
    });
    if (s.guitar) melody(s.guitar, "guitar", 1);
    if (s.organ && !/^[x=.]+$/.test(s.organ)) melody(s.organ, "organ", 0.8);
  }
  return out;
}

export const stepSeconds = (song: Pick<Song, "bpm">) => 60 / song.bpm / 4;
export const stepsOf = (song: Song) => song.form.split(" ").reduce((n, name) => n + (song.sections[name]?.chords.split(" ").length ?? 0) * 16, 0);
export const secondsOf = (song: Song) => stepsOf(song) * stepSeconds(song);

/* ── Instruments ── */

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Kit {
  noise: AudioBuffer;
  strings: Map<number, { buffer: AudioBuffer; rate: number }>;
  drawbars: PeriodicWave;
}
const kits = new WeakMap<BaseAudioContext, Kit>();

/** The same hiss on every machine. */
function noiseOf(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    data[i] = seed / 2147483648;
  }
  return buffer;
}
function kitOf(ctx: BaseAudioContext): Kit {
  let kit = kits.get(ctx);
  if (!kit) {
    const drawbars = ctx.createPeriodicWave(new Float32Array(10), new Float32Array([0, 1, 0.75, 0.5, 0.42, 0, 0.18, 0, 0.12, 0]));
    kit = { noise: noiseOf(ctx), strings: new Map(), drawbars };
    kits.set(ctx, kit);
  }
  return kit;
}

/** A plucked string: the kink a pick leaves in it goes round a loop as long as the note, losing its top each time. */
function stringOf(ctx: BaseAudioContext, kit: Kit, midi: number) {
  let s = kit.strings.get(midi);
  if (!s) {
    const f = hz(midi);
    const n = Math.max(2, Math.round(ctx.sampleRate / f - 0.5));
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2.4), ctx.sampleRate);
    const d = buffer.getChannelData(0);
    // Picked a seventh of the way along. The overtones a string picked there has, and none a speaker would not pass.
    const top = Math.floor(Math.min(n / 2.2, 6000 / f));
    for (let h = 1; h <= top; h++) {
      const a = Math.sin((Math.PI * h) / 7) / h;
      for (let i = 0; i < n; i++) d[i] = d[i]! + a * Math.sin((2 * Math.PI * h * i) / n);
    }
    // Low strings ring for five seconds, high ones for about three.
    const keep = 10 ** (-3 / (f * (5 - (midi - 40) * 0.045)));
    for (let i = n; i < d.length; i++) d[i] = keep * (0.5 * d[i - n]! + 0.5 * (d[i - n - 1] ?? 0));
    // Every note as loud as the next, whatever its overtones add up to.
    const first = d.subarray(0, Math.floor(ctx.sampleRate * 0.15));
    let sum = 0;
    for (const v of first) sum += v * v;
    const even = 0.17 / Math.sqrt(sum / first.length);
    for (let i = 0; i < d.length; i++) d[i] = d[i]! * even;
    s = { buffer, rate: (f * (n + 0.5)) / ctx.sampleRate };
    kit.strings.set(midi, s);
  }
  return s;
}

export type Buses = Record<Part, AudioNode>;

/** Plays everything that starts on one sixteenth. Returns the sources, so a pause can stop what is still ringing. */
export function scheduleStep(ctx: BaseAudioContext, buses: Buses, hits: readonly Hit[], at: number, step: number): AudioScheduledSourceNode[] {
  const kit = kitOf(ctx);
  const made: AudioScheduledSourceNode[] = [];
  const envelope = (level: number, attack: number, hold: number, release: number, into: AudioNode) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + attack);
    g.gain.setValueAtTime(Math.max(0.0002, level), at + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
    g.connect(into);
    return g;
  };
  const run = (node: AudioScheduledSourceNode, seconds: number, offset?: number) => {
    if (offset !== undefined) (node as AudioBufferSourceNode).start(at, offset);
    else node.start(at);
    node.stop(at + seconds);
    made.push(node);
  };
  const tone = (type: OscillatorType, from: number, to: number, fall: number, seconds: number, into: AudioNode) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + fall);
    o.connect(into);
    run(o, seconds);
  };
  const hiss = (cut: number, type: BiquadFilterType, seconds: number, into: AudioNode, offset: number) => {
    const n = ctx.createBufferSource();
    n.buffer = kit.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = cut;
    n.connect(f).connect(into);
    run(n, seconds, offset);
  };

  for (const h of hits) {
    const out = buses[h.part];
    const long = h.length * step;
    if (h.kind === "kick") {
      tone("sine", 145, 46, 0.09, 0.3, envelope(0.95 * h.level, 0.002, 0.05, 0.2, out));
    } else if (h.kind === "snare") {
      hiss(1700, "highpass", 0.2, envelope(0.42 * h.level, 0.001, 0.015, 0.15, out), 0.1);
      tone("triangle", 215, 165, 0.06, 0.12, envelope(0.4 * h.level, 0.001, 0.01, 0.09, out));
    } else if (h.kind === "rim") {
      tone("triangle", 1720, 1480, 0.02, 0.05, envelope(0.3 * h.level, 0.001, 0.004, 0.035, out));
    } else if (h.kind === "hat") {
      hiss(8200, "highpass", 0.09, envelope(0.17 * h.level, 0.001, 0.008, 0.055, out), 0.5);
    } else if (h.kind === "tom") {
      tone("sine", 178, 92, 0.14, 0.34, envelope(0.6 * h.level, 0.002, 0.03, 0.26, out));
    } else if (h.kind === "crash") {
      hiss(5200, "highpass", 1.5, envelope(0.2 * h.level, 0.002, 0.03, 1.4, out), 0.8);
    } else if (h.part === "bass") {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 2;
      f.frequency.setValueAtTime(900, at);
      f.frequency.exponentialRampToValueAtTime(260, at + Math.min(0.25, long));
      f.connect(envelope(0.45 * h.level, 0.006, Math.max(0.03, long * 0.72 - 0.04), 0.07, out));
      tone("sawtooth", hz(h.midi), hz(h.midi), 0.01, long + 0.2, f);
      tone("triangle", hz(h.midi), hz(h.midi), 0.01, long + 0.2, f);
    } else if (h.part === "guitar") {
      const s = stringOf(ctx, kit, h.midi);
      const n = ctx.createBufferSource();
      n.buffer = s.buffer;
      n.playbackRate.value = s.rate;
      if (h.length >= 6) {
        // The left hand leans on the arm once the note is standing.
        const lfo = ctx.createOscillator();
        const lean = ctx.createGain();
        lfo.frequency.value = 5.2;
        lean.gain.setValueAtTime(0, at);
        lean.gain.linearRampToValueAtTime(16, at + 0.5);
        lfo.connect(lean).connect(n.detune);
        run(lfo, long + 0.5);
      }
      n.connect(envelope(h.level, 0.001, Math.max(0.02, long * 0.92), h.length < 2 ? 0.035 : 0.4, out));
      run(n, long + 0.6);
    } else {
      const o = ctx.createOscillator();
      o.setPeriodicWave(kit.drawbars);
      o.frequency.value = hz(h.midi);
      o.connect(envelope(0.56 * h.level, 0.012, Math.max(0.03, long * 0.9 - 0.03), 0.09, out));
      run(o, long + 0.2);
    }
  }
  return made;
}

/* ── The room ── */

/** What reaches one spot on the floor, by player. */
export interface Channel {
  /** 0 to about 1. */
  gain: number;
  /** -1 left to 1 right. */
  pan: number;
  /** Where the treble ends, in Hz: air and people take it first. */
  cut: number;
}
export interface Mix {
  parts: Partial<Record<Part, Channel>>;
  /** How much of the sound comes off the walls, 0 to 1. */
  wet: number;
  /** Seconds a clap takes to die away. */
  tail: number;
  /** Heard from outside. */
  wall: boolean;
}

function echoOf(ctx: BaseAudioContext, tail: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * (tail + 0.05)));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const hiss = kitOf(ctx).noise.getChannelData(0);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    let last = 0;
    for (let i = 0; i < length; i++) {
      // Falls by 60 dB in `tail` seconds, and duller towards the end.
      const t = i / ctx.sampleRate;
      const raw = hiss[(i * (c + 1) + c * 7919) % hiss.length]! * 10 ** ((-3 * t) / tail);
      const dull = Math.min(0.9, 0.35 + t / tail);
      last = last * dull + raw * (1 - dull);
      d[i] = last;
    }
  }
  return buffer;
}

export interface Desk {
  buses: Buses;
  set: (mix: Mix, seconds?: number) => void;
  /** How loud each player is right now at the spot, 0 to 1. */
  levels: () => Record<Part, number>;
  out: GainNode;
}

export function buildDesk(ctx: BaseAudioContext, into: AudioNode): Desk {
  const out = ctx.createGain();
  const wall = ctx.createBiquadFilter();
  wall.type = "lowpass";
  wall.frequency.value = 20000;
  const press = ctx.createDynamicsCompressor();
  press.threshold.value = -14;
  press.ratio.value = 4;
  // And a stop for the peaks right in front of the drums.
  const stop = ctx.createDynamicsCompressor();
  stop.threshold.value = -5;
  stop.knee.value = 0;
  stop.ratio.value = 20;
  stop.attack.value = 0.001;
  stop.release.value = 0.08;
  const trim = ctx.createGain();
  trim.gain.value = 0.72;
  out.connect(wall).connect(press).connect(stop).connect(trim).connect(into);
  const dry = ctx.createGain();
  const wet = ctx.createGain();
  dry.connect(out);
  let echo: { node: ConvolverNode; fade: GainNode } | null = null;
  let tail = 0;
  const send = ctx.createGain();
  wet.connect(out);

  const channels = Object.fromEntries(
    PARTS.map((part) => {
      const bus = ctx.createGain();
      const cut = ctx.createBiquadFilter();
      cut.type = "lowpass";
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner();
      const meter = ctx.createAnalyser();
      meter.fftSize = 256;
      if (part === "organ") {
        // The turning speaker in the lid.
        const turn = ctx.createGain();
        turn.gain.value = 0.86;
        const lfo = ctx.createOscillator();
        const by = ctx.createGain();
        lfo.frequency.value = 6.1;
        by.gain.value = 0.14;
        lfo.connect(by).connect(turn.gain);
        lfo.start();
        bus.connect(turn).connect(cut);
      } else if (part === "guitar") {
        // An old amplifier: no deep bass, nothing above five kilohertz, and a spring in the bottom of the box.
        const low = ctx.createBiquadFilter();
        low.type = "highpass";
        low.frequency.value = 90;
        const cone = ctx.createBiquadFilter();
        cone.type = "lowpass";
        cone.frequency.value = 4800;
        const spring = ctx.createConvolver();
        spring.buffer = echoOf(ctx, 1.5);
        const thin = ctx.createBiquadFilter();
        thin.type = "highpass";
        thin.frequency.value = 350;
        const by = ctx.createGain();
        by.gain.value = 0.5;
        bus.connect(low).connect(cone).connect(cut);
        cone.connect(thin).connect(spring).connect(by).connect(cut);
      } else bus.connect(cut);
      cut.connect(gain).connect(pan).connect(dry);
      gain.connect(meter);
      gain.connect(send);
      return [part, { bus, cut, gain, pan, meter }] as const;
    }),
  ) as Record<Part, { bus: GainNode; cut: BiquadFilterNode; gain: GainNode; pan: StereoPannerNode; meter: AnalyserNode }>;

  const read = new Float32Array(256);
  return {
    out,
    buses: { drums: channels.drums.bus, bass: channels.bass.bus, guitar: channels.guitar.bus, organ: channels.organ.bus },
    set(mix, seconds = 0.08) {
      const t = ctx.currentTime;
      const to = (p: AudioParam, v: number) => {
        p.cancelScheduledValues(t);
        if (seconds) p.setTargetAtTime(v, t, seconds / 2);
        else p.setValueAtTime(v, t);
      };
      for (const part of PARTS) {
        const c = mix.parts[part];
        to(channels[part].gain.gain, c?.gain ?? 0);
        to(channels[part].pan.pan, c?.pan ?? 0);
        to(channels[part].cut.frequency, c?.cut ?? 18000);
      }
      to(dry.gain, 1 - mix.wet * 0.6);
      to(wet.gain, mix.wet * 0.9);
      to(wall.frequency, mix.wall ? 210 : 20000);
      to(out.gain, mix.wall ? 0.85 : 1.3);
      if (Math.abs(tail - mix.tail) > 0.05) {
        tail = mix.tail;
        const node = ctx.createConvolver();
        node.buffer = echoOf(ctx, tail);
        const fade = ctx.createGain();
        send.connect(node).connect(fade).connect(wet);
        if (echo) {
          // The old room rings out for a moment while the new one comes up, or the change would click.
          const old = echo;
          send.disconnect(old.node);
          old.fade.gain.setTargetAtTime(0, t, 0.05);
          setTimeout(() => old.fade.disconnect(), 500);
          fade.gain.setValueAtTime(0, t);
          fade.gain.setTargetAtTime(1, t, 0.05);
        }
        echo = { node, fade };
      }
    },
    levels() {
      return Object.fromEntries(
        PARTS.map((p) => {
          channels[p].meter.getFloatTimeDomainData(read);
          let sum = 0;
          for (const v of read) sum += v * v;
          return [p, Math.min(1, Math.sqrt(sum / read.length) * 5)];
        }),
      ) as Record<Part, number>;
    },
  };
}

/* ── Playing ── */

export interface Player {
  play: (song: number, seconds?: number) => Promise<void>;
  pause: () => void;
  seek: (seconds: number) => void;
  mix: (mix: Mix) => void;
  /** Seconds into the song that is on. */
  at: () => number;
  levels: () => Record<Part, number> | null;
  close: () => void;
}

/** Plays songs in order. `onSong` says which one is on, `onStop` that the record is over. Rejects when there is no sound to be had. */
export function createPlayer(songs: readonly Song[], first: Mix, onSong: (index: number) => void, onStop: () => void): Player {
  let ctx: AudioContext | null = null;
  let desk: Desk | null = null;
  // Goes down for a moment when something is cut off, so a pause or a jump does not click.
  let fader: GainNode | null = null;
  let mixNow = first;
  let index = 0;
  let score: Hit[][] = [];
  let step = 0;
  let next = 0;
  let playing = false;
  // Counts presses, so a play still waiting for the browser gives way to the pause that came after it.
  let press = 0;
  let timer: number | undefined;
  // Which sixteenth sounds when, for the clock on the page: an anchor that moves on with every scheduled step.
  let anchor = { step: 0, time: 0 };
  const ringing = new Set<AudioScheduledSourceNode>();

  const load = (i: number) => {
    index = i;
    score = readSong(songs[i]!);
  };
  const at = () => {
    const s = stepSeconds(songs[index]!);
    if (!ctx || !playing) return step * s;
    return Math.max(0, Math.min(score.length * s, anchor.step * s + (ctx.currentTime - anchor.time)));
  };
  const hush = () => {
    if (!ctx || !fader) return;
    const t = ctx.currentTime;
    fader.gain.cancelScheduledValues(t);
    fader.gain.setTargetAtTime(0, t, 0.008);
    for (const node of ringing) {
      try {
        node.stop(t + 0.05);
      } catch {
        // Not started yet, or over already.
      }
    }
    ringing.clear();
  };
  const tick = () => {
    if (!ctx || !desk || !playing) return;
    // A hidden tab only gets a turn every second or so.
    const ahead = document.hidden ? 2.6 : 0.24;
    // The page was held up for longer than was scheduled: carry on from here instead of playing the lost notes at once.
    if (step < score.length && next < ctx.currentTime) {
      next = ctx.currentTime + 0.05;
      anchor = { step, time: next };
    }
    while (next < ctx.currentTime + ahead) {
      const s = stepSeconds(songs[index]!);
      if (step >= score.length) {
        if (index + 1 >= songs.length) {
          // The last chord rings out before the arm lifts.
          if (ctx.currentTime < next + 1.2) return;
          playing = false;
          step = 0;
          window.clearInterval(timer);
          onStop();
          return;
        }
        if (ctx.currentTime < next) return;
        load(index + 1);
        step = 0;
        next = ctx.currentTime + 1.1;
        anchor = { step: 0, time: next };
        onSong(index);
        continue;
      }
      for (const node of scheduleStep(ctx, desk.buses, score[step]!, next, s)) {
        ringing.add(node);
        node.onended = () => ringing.delete(node);
      }
      step++;
      next += s;
    }
  };
  const begin = () => {
    if (!ctx || !desk) return;
    hush();
    next = ctx.currentTime + 0.08;
    fader?.gain.setTargetAtTime(1, next - 0.02, 0.004);
    anchor = { step, time: next };
    playing = true;
    window.clearInterval(timer);
    timer = window.setInterval(tick, 60);
    tick();
  };
  // Leaving the tab: schedule further ahead now, before the browser slows the timer down.
  document.addEventListener("visibilitychange", tick);

  return {
    async play(song, seconds) {
      const mine = ++press;
      if (!ctx) {
        ctx = new AudioContext();
        fader = ctx.createGain();
        fader.connect(ctx.destination);
        desk = buildDesk(ctx, fader);
        desk.set(mixNow, 0);
      }
      // A page that was never touched keeps the context suspended without an error.
      await Promise.race([ctx.resume(), new Promise((_, no) => setTimeout(() => no(new Error("no sound")), 1500))]);
      if (mine !== press) return;
      const from = seconds ?? (song === index && score.length ? at() : 0);
      if (song !== index || !score.length) load(song);
      step = Math.min(score.length - 1, Math.max(0, Math.round(from / stepSeconds(songs[index]!))));
      onSong(index);
      begin();
    },
    pause() {
      press++;
      if (!playing) return;
      step = Math.min(score.length - 1, Math.round(at() / stepSeconds(songs[index]!)));
      playing = false;
      window.clearInterval(timer);
      hush();
    },
    seek(seconds) {
      if (!score.length) load(index);
      step = Math.min(score.length - 1, Math.max(0, Math.round(seconds / stepSeconds(songs[index]!))));
      if (playing) begin();
    },
    mix(mix) {
      mixNow = mix;
      desk?.set(mix);
    },
    at,
    levels: () => (playing && desk ? desk.levels() : null),
    close() {
      press++;
      playing = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      hush();
      void ctx?.close();
      ctx = null;
    },
  };
}
