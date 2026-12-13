import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-visualizer",
  title: "Voice Visualizer",
  description:
    "A voice agent's state and voice in four looks: a radial ring of bars, a dot-matrix grid, a single wave line, and a glowing aura drawn by a WebGL shader (with a 2D fallback). Connecting walks a light round the shape, listening blinks or pulses, thinking scans or spins, speaking follows the agent's audio from any source. Crisp canvas in the theme's colours, one loop only while visible, a calm mode, a still picture per state under reduced motion, and a spoken status.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice agent call screen", "Voice mode in a chat app", "Floating voice widget", "Phone support bot status"],
  examples: [
    { title: "Voice Visualizer", controls: ["Look", "Radial Grid Wave Aura", "State", "Connecting Listening Thinking Speaking Idle", "Size", "sm md lg", "Motion", "Auto Calm Still", "Use my microphone"], registry: ["voice-visualizer"] },
    { title: "Four looks through a turn", controls: [], registry: ["voice-visualizer"] },
  ],
  registry: ["voice-visualizer"],
  props: [
    {
      rows: [
        { name: "variant", type: "\"radial\" | \"grid\" | \"wave\" | \"aura\"", default: "\"radial\"", description: "The look. Aura needs WebGL and falls back to a soft 2D ring where it is missing." },
        { name: "state", type: "\"idle\" | \"connecting\" | \"initializing\" | \"listening\" | \"thinking\" | \"speaking\"", default: "\"idle\"", description: "The same states as Bar Visualizer. Speaking follows the audio; the others play a pattern." },
        { name: "stream / analyser", type: "MediaStream / AnalyserNode", description: "The agent's voice. An analyser is built for the stream only while speaking; its tracks stay yours." },
        { name: "bands / level", type: "number[] / number", description: "Levels you compute (resampled), or one level shaped into bands." },
        { name: "simulate", type: "boolean", default: "false", description: "Made-up speech when no source is given." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\" | number", default: "\"md\"", description: "64, 128 or 224px: the square for radial, grid and aura; the height of the wave, which fills its width." },
        { name: "motion", type: "\"auto\" | \"full\" | \"calm\" | \"still\"", default: "\"auto\"", description: "Auto is full, or still under reduced motion. Calm steps three times slower and keeps a third of the voice's movement." },
        { name: "color", type: "string", default: "accent", description: "Lit parts (any CSS colour or token); unlit parts use it at 16%." },
        { name: "barCount", type: "number", default: "12 at sm, else 24", description: "Bars in the radial look; a multiple of 4 reads best." },
        { name: "rows / columns", type: "number", default: "5 / 5", description: "Size of the grid." },
        { name: "colorShift", type: "number (0–1)", default: "0.15", description: "Hue drift across the aura's layers." },
        { name: "labels / announce", type: "Partial<Record<state, string>> / boolean", default: "— / true", description: "Words for the role=\"status\" line, and whether to render it (off when the page already says the state)." },
      ],
    },
  ],
  handles: [
    "Draws on one canvas at the device pixel ratio in the theme's colours, repainting when the theme changes; the aura renders on WebGL at up to 2× and adapts its blend to a light or a dark background.",
    "Runs one requestAnimationFrame loop only while the visualizer is on screen in a visible tab; values ease between states instead of jumping.",
    "Reads the agent's voice from a stream, an analyser, your bands, one level or a simulation, and never opens a microphone itself.",
    "Under reduced motion (or motion=\"still\") each state is one still, complete picture.",
    "Says the state in a role=\"status\" line, in your words if you pass labels.",
  ],
  states: [
    { state: "Connecting / starting up", moves: "Radial: a pair of opposite bars walks round the ring. Grid: one dot walks the outer square. Wave: fast, low ripple that pulses. Aura: a tight ring that flickers.", timing: "500ms (250ms starting up) a step; grid 100ms" },
    { state: "Listening", moves: "Radial: every k-th bar lights in turn. Grid: the centre dot blinks. Wave and aura: a slow pulse.", timing: "500ms a step; 900ms blink; 750ms pulse" },
    { state: "Thinking", moves: "Radial: a lit pattern spins. Grid: a scanner runs along the middle row. Wave: fast ripple. Aura: brightness flickers.", timing: "5s a turn; 100ms a step" },
    { state: "Speaking", moves: "Radial: bars grow with the voice. Grid: each column is a meter from the middle row. Wave: height and frequency follow the voice. Aura: the ring swells with it.", timing: "eased, 60–90ms" },
    { state: "Idle", moves: "Unlit; the wave is a flat line, the aura a small slow ring", timing: "eased, then slow" },
    { state: "Reduced motion", moves: "One still picture per state; speaking shows a mid-level shape", timing: "0ms" },
  ],
  worksWith: [
    { slug: "bar-visualizer", title: "Bar Visualizer", note: "The same states as a row of bars." },
    { slug: "voice-session", title: "Voice Session", note: "Uses it as the stage of a full call screen." },
    { slug: "voice-orb", title: "Voice Orb", note: "A particle orb for heroes and landing pages." },
  ],
  notes: [],
  whenToUse: [
    "The centre of a voice call or voice mode, where the agent's turn should read at a glance.",
    "A small status mark (sm) beside a voice agent's name.",
  ],
  whenNotToUse: [
    "A user's own microphone level while dictating: use [Live Waveform](/docs/live-waveform).",
    "A row of bars in a card: use [Bar Visualizer](/docs/bar-visualizer).",
  ],
};

export default meta;
