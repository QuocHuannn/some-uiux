import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bar-visualizer",
  title: "Bar Visualizer",
  description: "What a voice agent is doing, as a row of bars: connecting and starting up sweep in from both ends, listening blinks the middle bar, thinking runs a scanner, and speaking lights every bar while they follow the audio. Any source (stream, analyser, your own bands, a level or a simulation), a spoken status for screen readers, and a still picture per state under reduced motion.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice agent call", "Assistant status", "Phone support bot", "Voice mode in a chat app"],
  examples: [
    { title: "Bar Visualizer", controls: ["State", "Connecting Listening Thinking Speaking Idle", "Bars", "7 15 25", "Use my microphone"], registry: ["bar-visualizer"] },
    { title: "In a call card", controls: [], registry: ["bar-visualizer"] },
  ],
  registry: ["bar-visualizer"],
  props: [
    {
      rows: [
        { name: "state", type: "\"idle\" | \"connecting\" | \"initializing\" | \"listening\" | \"thinking\" | \"speaking\"", default: "\"idle\"", description: "Drives the lit pattern and whether the bars follow the audio (listening and speaking)." },
        { name: "barCount", type: "number", default: "15", description: "How many bars. Their width (2 to 12px) and gap fit the box." },
        { name: "stream / analyser", type: "MediaStream / AnalyserNode", description: "Audio to follow. An analyser is built for the stream only while listening or speaking; its tracks stay yours." },
        { name: "bands / level", type: "number[] / number", description: "Levels you compute (resampled to barCount), or one level shaped into bars." },
        { name: "simulate", type: "boolean", default: "false", description: "Made-up audio when no source is given." },
        { name: "mirror", type: "boolean", default: "true", description: "Lows in the middle, highs at both ends." },
        { name: "minHeight / maxHeight", type: "number (percent)", default: "20 / 100", description: "Shortest and tallest bar." },
        { name: "align", type: "\"center\" | \"bottom\"", default: "\"center\"", description: "Bars grow from the middle or from the bottom." },
        { name: "color / restColor", type: "string", default: "accent / muted", description: "Lit and unlit bars." },
        { name: "labels", type: "Partial<Record<state, string>>", description: "Words for the status line (role=\"status\"): Connecting, Listening, Thinking…" },
        { name: "className", type: "string", description: "The box is h-32, rounded, on a muted fill; size and restyle it here." },
      ],
    },
  ],
  handles: [
    "Draws on a canvas at the device pixel ratio, in the theme's colours.",
    "One rAF loop while a state animates or the bars move, only on screen in a visible tab.",
    "A role=\"status\" line says the state when it changes.",
  ],
  states: [
    { state: "Connecting / starting up", moves: "A lit pair walks in from both ends", timing: "2s per sweep" },
    { state: "Listening", moves: "The middle bar blinks; the bars follow your voice", timing: "500ms blink" },
    { state: "Thinking", moves: "One lit bar runs to the end and back", timing: "80ms a step" },
    { state: "Speaking", moves: "Every bar lit, following the agent's audio", timing: "eased, about 90ms" },
    { state: "Idle", moves: "Bars settle to the shortest height, nothing lit", timing: "eased, then still" },
    { state: "Reduced motion", moves: "One still picture per state: the middle bar lit for listening, three for thinking, all for speaking", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-orb", title: "Voice Orb", note: "The same four states as an orb." },
    { slug: "live-waveform", title: "Live Waveform", note: "Bars that follow a voice, without states." },
    { slug: "call-overlay", title: "Call Overlay", note: "Controls for the call around it." },
  ],
  notes: [],
  whenToUse: [
    "Show which turn a voice agent is in at a glance, in a call screen or a voice mode.",
  ],
  whenNotToUse: [
    "A hero illustration of an agent: use [Voice Orb](/docs/voice-orb).",
    "A plain level for dictation: use [Live Waveform](/docs/live-waveform).",
  ],
};

export default meta;
