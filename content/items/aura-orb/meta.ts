import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "aura-orb",
  title: "Aura Orb",
  description: "A soft, colour-led orb for voice mode. Layered conic gradients turn under a blur with a drifting sheen and a lit rim: it breathes when idle, turns faster while thinking, and swells and sharpens with a live audio level while listening or speaking.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice mode in a chat app", "A voice agent call screen", "Dictation in a composer", "An assistant's presence on an empty state"],
  examples: [
    { title: "Aura Orb", controls: ["State", "Idle Listening Thinking Speaking", "Size", "SM MD LG", "Colours", "Aura Dusk Chart tokens", "Play a conversation Use microphone"], registry: ["aura-orb", "voice-orb"] },
    { title: "Voice mode panel", controls: [], registry: ["aura-orb", "voice-orb", "button"] },
  ],
  registry: ["aura-orb"],
  props: [
    {
      rows: [
        { name: "state", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\"", default: "\"idle\"", description: "Idle breathes slowly and desaturates a touch; listening and speaking follow the level; thinking turns 2.2× faster with no change in size." },
        { name: "amplitude", type: "number (0–1)", description: "Live audio level while listening (the microphone) or speaking (the voice output). The orb swells by up to 12% and its blur tightens by up to 45%. Without it, speaking pulses gently on its own. Voice Orb's useMicAmplitude and useSimulatedAmplitude produce it." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\" | number", default: "\"md\"", description: "96, 160 or 240 px, or any number of px (blur, dot pattern and rim scale with it; works down to about 24 px)." },
        { name: "colors", type: "[string, string, string, string]", default: "indigo, sky, violet, teal", description: "The four gradient colours: CSS colours or tokens (var(--chart-1)). The defaults are tuned for light and dark." },
        { name: "base", type: "string", default: "pale / deep indigo", description: "The body under the gradients." },
        { name: "period", type: "number (s)", default: "20", description: "Seconds for one turn at rest; each state multiplies the speed, and changes ease over about a second instead of snapping." },
        { name: "caption", type: "ReactNode | boolean", description: "Text under the orb; true shows the state (Listening). Wrap your own captions in aria-live if they change." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the orb. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "label", type: "string", default: "\"Voice assistant\"", description: "Accessible name (role=img); the state is appended: Voice assistant, listening." },
        { name: "className", type: "string", description: "On the wrapper." },
        { name: "Motion", type: "one rAF loop", description: "Writes the gradient angle, the sheen position and two override variables (size, blur) each frame; the level has a fast attack and a slower release. The angle wraps at 720° so no gradient ever jumps. Stops when not live." },
      ],
    },
  ],
  handles: [
    "Paints a sphere from seven conic gradients on one layer, each turning at its own multiple of one angle, under a blur, a soft dot texture, a drifting sheen and a lit rim with a shaded base.",
    "Eases between state speeds instead of jumping, breathes slowly when idle and turns faster while thinking without changing size, so the layout stays calm while work happens.",
    "Follows a live audio level with a fast attack and slower release: louder input swells the orb and sharpens its colours.",
    "Pulses on its own while speaking when no level is passed.",
    "Names itself with the state for assistive tech and shows an optional caption.",
    "Stops offscreen, in hidden tabs and when paused; with reduced motion the orb is still and the level shows as a size step.",
  ],
  states: [
    { state: "Idle", moves: "Slow turn, breathes in and out", timing: "20s turn, 5.5s breath" },
    { state: "Listening", moves: "Turns 1.4× faster, swells and sharpens with the level", timing: "attack ~55ms, release ~170ms" },
    { state: "Thinking", moves: "Turns 2.2× faster, saturates, no size change", timing: "speed eases over ~1s" },
    { state: "Speaking", moves: "Turns 1.2× faster, follows the output level or a gentle pulse", timing: "continuous" },
    { state: "Paused / offscreen / hidden tab", moves: "Holds its colours and returns to the stepped size", timing: "none" },
    { state: "Reduced motion", moves: "Still orb; the level shows as a 4% or 8% size step", timing: "160ms step" },
  ],
  worksWith: [
    { slug: "voice-orb", title: "Voice Orb", note: "The dot-sphere and glass alternatives with the same states; its amplitude hooks feed this orb too." },
    { slug: "call-overlay", title: "Call Overlay", note: "Put the orb in a full voice call screen." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The orb is role=img with the state in its name, so a screen reader hears Voice assistant, listening. State changes should also be announced in text: put the caption or transcript in an aria-live region, as the examples do.",
        "Colour is never the only signal: pair the orb with a caption or the call controls' labels. With prefers-reduced-motion the orb does not turn or breathe; a loud level still shows as a small size step so the user sees they are heard.",
      ],
    },
  ],
  whenToUse: ["The visible presence of a voice assistant: listening, thinking and speaking, in a voice mode screen or a call card."],
  whenNotToUse: [
    "A precise level meter (gain staging, mic setup): use a level bar or [Waveform](/docs/waveform).",
    "Many orbs at once in a list: each runs its own loop while on screen.",
    "A dotted or glass look: use [Voice Orb](/docs/voice-orb).",
  ],
};

export default meta;
