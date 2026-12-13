import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-button",
  title: "Voice Button",
  description: "A push-to-talk button in the kit's button style: a label, then a small well that shows a shortcut while idle, live bars while recording, a soft wave while it works, and a check or a cross when it is done. Toggle or hold-to-talk, focusable in every state, its state said to screen readers. The bars follow the stream or level you pass, or a simulation; the button never opens a microphone.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Dictation in a composer", "Voice search", "Voice notes", "Fill a form by voice", "Walkie-talkie style chat"],
  examples: [
    { title: "Voice Button", controls: ["Outcome", "Success Error", "Size", "Small Medium Large", "Use my microphone"], registry: ["voice-button"] },
    { title: "Hold to talk", controls: [], registry: ["voice-button"] },
  ],
  registry: ["voice-button"],
  props: [
    {
      rows: [
        { name: "state", type: "\"idle\" | \"recording\" | \"processing\" | \"success\" | \"error\"", default: "\"idle\"", description: "You set it. Presses are ignored while processing, but the button keeps focus (aria-disabled, aria-busy)." },
        { name: "mode", type: "\"toggle\" | \"hold\"", default: "\"toggle\"", description: "Toggle: onPress on each press. Hold: onPressStart when the pointer, Space or Enter goes down and onPressEnd when it is released, cancelled or focus leaves." },
        { name: "onPress / onPressStart / onPressEnd", type: "() => void", description: "The presses. Start and stop your recorder here." },
        { name: "label", type: "ReactNode", description: "Text before the well. Without it the button is square and the well fills it: give it an aria-label." },
        { name: "shortcut", type: "string", description: "A hint shown in the well while idle, such as ⌥Space. Display only; bind the key yourself (the example does)." },
        { name: "icon", type: "ReactNode", default: "microphone", description: "The square button's idle icon." },
        { name: "stream / analyser / level", type: "MediaStream / AnalyserNode / number", description: "What the bars follow while recording." },
        { name: "simulate", type: "boolean", default: "true", description: "Made-up bars while recording when no source is given, so the button always shows it is listening." },
        { name: "feedbackMs", type: "number", default: "1500", description: "How long the check or cross shows." },
        { name: "size / variant", type: "\"sm\" | \"md\" | \"lg\" / \"secondary\" | \"ghost\"", default: "\"md\" / \"secondary\"", description: "Button sizes and looks from Button." },
        { name: "statusText", type: "Partial<Record<state, string>>", description: "What the status line says per state (Recording, Working on it, Done, That did not work)." },
      ],
    },
  ],
  handles: [
    "aria-pressed while recording; aria-busy while processing; a role=\"status\" line announces each change after the first render.",
    "Hold mode captures the pointer, ignores key repeat, and ends on release, cancel or blur, so a lost pointer never leaves it recording.",
    "The well crossfades between shortcut, bars, check and cross (opacity only).",
  ],
  states: [
    { state: "Press", moves: "The chip presses in to 0.97", timing: "120ms, ease out" },
    { state: "Recording", moves: "The well tints with the accent, the ring firms up, bars follow the voice", timing: "180ms, then live" },
    { state: "Processing", moves: "The bars blend into a slow wave", timing: "500ms blend" },
    { state: "Success / error", moves: "A check or a cross fades in over the well, then out", timing: "180ms in, shown 1500ms" },
    { state: "Reduced motion", moves: "Crossfades are instant; the bars hold a still shape", timing: "0ms" },
  ],
  worksWith: [
    { slug: "live-waveform", title: "Live Waveform", note: "The bars in the well, and useMicrophone to open the microphone." },
    { slug: "voice-form", title: "Voice Form", note: "A form filled by voice with this button." },
    { slug: "chat-composer", title: "Chat Composer", note: "Put the button next to the send button for dictation." },
  ],
  notes: [],
  whenToUse: [
    "Start and stop voice input in a composer, a search box or a form.",
    "Hold-to-talk for short messages, like a walkie-talkie.",
  ],
  whenNotToUse: [
    "A call with mute, hold and end: use [Call Overlay](/docs/call-overlay).",
  ],
};

export default meta;
