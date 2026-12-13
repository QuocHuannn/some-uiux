import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "live-waveform",
  title: "Live Waveform",
  description: "Bars that follow a voice as it happens. Give it any source: a MediaStream you opened, an AnalyserNode you already have, a level you push (your text-to-speech or call stats), or a simulation for previews. Static bars mirrored round the middle or a scrolling history; a soft processing wave grows out of the last bars, and stopping fades down to a row of dots. It never opens the microphone itself.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Dictation", "Voice agent input", "Recording in progress", "Agent speaking indicator", "Microphone check"],
  examples: [
    { title: "Live Waveform", controls: ["State", "Idle Listening Processing", "Use my microphone"], registry: ["live-waveform"] },
    { title: "Agent voice from a pushed level", controls: [], registry: ["live-waveform"] },
  ],
  registry: ["live-waveform"],
  props: [
    {
      title: "LiveWaveform",
      rows: [
        { name: "active", type: "boolean", default: "false", description: "Listening: the bars follow the source." },
        { name: "processing", type: "boolean", default: "false", description: "Working on what it heard: a soft wave that grows out of the last bars. Ignored while active." },
        { name: "stream", type: "MediaStream | null", description: "A microphone or any audio stream you opened. Read through its own AnalyserNode (built only while active); its tracks stay yours." },
        { name: "analyser", type: "AnalyserNode | null", description: "An analyser you already have (a WebRTC call, an audio element graph). Wins over stream." },
        { name: "level", type: "number (0–1)", description: "A level you push as often as you like. Used when there is no stream or analyser." },
        { name: "simulate", type: "boolean", default: "false", description: "Made-up speech while active and nothing else is given: demos, previews before the microphone is allowed." },
        { name: "mode", type: "\"static\" | \"scrolling\"", default: "\"static\"", description: "Static: bars in place, mirrored round the middle. Scrolling: a history moving right to left." },
        { name: "sensitivity / updateEvery", type: "number", default: "1 / 30", description: "Gain on the readings, and how often a reading is taken in ms." },
        { name: "height / barWidth / barGap / barRadius / minBarHeight", type: "number", default: "64 / 3 / 1 / half / 2", description: "Geometry in px. Silence is a row of minBarHeight dots." },
        { name: "color / fade", type: "string / boolean | number", default: "currentColor / scrolling only", description: "Bar colour (a text-* class sets it) and faded ends." },
        { name: "label", type: "string", description: "Names it (role=\"img\"). Without it the drawing is decorative and hidden." },
      ],
    },
    {
      title: "Hooks",
      rows: [
        { name: "useMicrophone", type: "({ deviceId?, constraints? }) => { stream, status, error, supported, start, stop }", description: "A microphone you open with start() from a click and close with stop(). start() resolves with { stream, status, error } at once, so you can show the reason without waiting for a render. status is idle, requesting, live, denied, unavailable or error, with a sentence in error; it never throws, reopens on a device change and stops its tracks on unmount." },
        { name: "useAnalyser", type: "(stream, { fftSize, smoothing, enabled }) => AnalyserNode | null", description: "An analyser for any stream, its own AudioContext closed on cleanup." },
        { name: "readLevel / readBands", type: "(analyser, …) => number | number[]", description: "The speech-band loudness, or N bands (mirrored if you like), 0 to 1, without allocating per frame." },
      ],
    },
  ],
  handles: [
    "Draws on a canvas at the device pixel ratio with every bar on a device pixel, in your theme's colour, repainted on theme change.",
    "One rAF loop, only while it is active, processing or fading, and only on screen in a visible tab.",
    "Builds an AudioContext only while active, closes it after, and never stops a track it did not open.",
    "Under reduced motion each state is a still, complete picture; while listening the bars only light up when there is sound.",
  ],
  states: [
    { state: "Idle", moves: "A row of quiet dots; nothing runs", timing: "none" },
    { state: "Listening", moves: "Bars follow the source; scrolling mode moves right to left", timing: "a reading every 30ms" },
    { state: "Processing", moves: "The last bars blend into a slow wave", timing: "500ms blend, then continuous" },
    { state: "Stop", moves: "Bars fall back to the dots", timing: "about 400ms, ease out" },
    { state: "Offscreen or hidden tab", moves: "Holds the last frame", timing: "none" },
    { state: "Reduced motion", moves: "A still shape that lights up with sound (checked four times a second)", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-button", title: "Voice Button", note: "A push-to-talk button with this waveform in its well." },
    { slug: "bar-visualizer", title: "Bar Visualizer", note: "The agent's state as bars." },
    { slug: "waveform", title: "Waveform", note: "Bars for recorded audio, with a scrubber." },
    { slug: "call-overlay", title: "Call Overlay", note: "A call pill with a five-bar level meter." },
  ],
  notes: [
    {
      title: "Microphone and privacy",
      paragraphs: [
        "Nothing here asks for the microphone on its own. Call useMicrophone().start() from a click, pass the stream, and stop it when you are done. The waveform only reads levels; no audio is recorded or sent.",
        "Show what the person can do when access fails: status is denied (blocked in the browser), unavailable (no device, or an insecure page) or error, each with a sentence you can show as is.",
      ],
    },
  ],
  whenToUse: [
    "Show that the app hears someone while they talk: dictation, a voice agent, a recording.",
    "Show an agent speaking from the level of your own audio pipeline.",
  ],
  whenNotToUse: [
    "Recorded audio with a seek bar: use [Waveform](/docs/waveform).",
    "An agent's connecting, listening, thinking and speaking states: use [Bar Visualizer](/docs/bar-visualizer) or [Voice Orb](/docs/voice-orb).",
  ],
};

export default meta;
