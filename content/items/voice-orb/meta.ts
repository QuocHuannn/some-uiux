import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-orb",
  title: "Voice Orb",
  description: "An orb for voice agents: a turning sphere of dots that breathes when idle, pushes out with the sound while listening, collapses into a spinning ring while thinking and ripples while speaking. Switch to the fluid look for colour or tiny sizes.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [],
  examples: [
    {
      title: "Voice Orb",
      controls: [
        "State",
        "Idle Listening Thinking Speaking",
        "Look",
        "Particles Fluid",
        "Play a conversation Use microphone",
        "Preview",
        "![Voice Orb preview]"
      ],
      registry: [
        "voice-orb"
      ],
    },
    {
      title: "Voice Orb 2",
      controls: [],
      registry: [
        "voice-orb"
      ],
    }
  ],
  registry: [
    "voice-orb"
  ],
  props: [
    {
      rows: [
        {
          name: "variant",
          type: "\"particles\" | \"fluid\"",
          default: "\"particles\"",
          description: "Particles: a turning sphere of dots on canvas. Fluid: soft colour flowing inside a glass sphere, pure CSS."
        },
        {
          name: "state",
          type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\"",
          default: "\"idle\"",
          description: "Particles: idle breathes, listening pushes the dots out with the sound, thinking collapses into a spinning ring, speaking sends ripples across. Fluid: idle drifts, listening draws rings in, thinking swirls with a comet on the rim, speaking ripples out."
        },
        {
          name: "amplitude",
          type: "number (0–1)",
          description: "Live loudness while listening or speaking: the layers and the glow swell with it. Without it the orb makes its own speech-like motion."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\" | number",
          default: "\"md\"",
          description: "120, 200 or 280 px wide, or a number (it works down to ~32 px)."
        },
        {
          name: "tone",
          type: "\"deep\" | \"bright\"",
          default: "\"deep\"",
          description: "Fluid: deep shades the body toward night, for dark pages. Bright keeps every layer light, so a warm hue stays a clean coral to peach with no brown in between, for light pages."
        },
        {
          name: "hue / accent",
          type: "string (CSS colour)",
          default: "indigo / violet",
          description: "Fluid: the orb's colour and the colour flowing inside it. Particles: the dots use currentColor; accent tints the front dots."
        },
        {
          name: "caption",
          type: "ReactNode | boolean",
          description: "Text under the orb; true shows the state."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the orb at rest."
        },
        {
          name: "label",
          type: "string",
          default: "\"Voice assistant, idle\"",
          description: "Accessible description (role=img)."
        },
        {
          name: "useSimulatedAmplitude(on)",
          type: "hook → number",
          description: "A speech-like 0–1 curve for demos (speechEnvelope). One rAF loop at ~30 fps, only while on."
        },
        {
          name: "useMicAmplitude(on)",
          type: "hook → { amplitude, active, error }",
          description: "Loudness from the microphone while on. Asks once; stops the stream when off. Audio stays in the page."
        },
        {
          name: "Motion",
          type: "-",
          description: "States morph over ~0.6s. Particles: one rAF on a DPR-aware canvas, no per-frame allocation. Fluid: transform, opacity and static blur only. Both pause offscreen, in hidden tabs and on paused; prefers-reduced-motion shows a still orb in the state's shape."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Voice agents: a single orb that shows idle, listening, thinking and speaking, optionally driven by live audio.",
    "Hands-free or call-style screens where text is secondary.",
    "Particles for a calm, monochrome look on a dark stage; fluid for colour or very small sizes such as a mic button."
  ],
  whenNotToUse: [
    "As the only status. Pair it with a caption or a live region so the state can be read.",
    "Text chat thinking indicators: use [Thinking State](/docs/thinking-state).",
    "A generic loading state: use [Spinner](/docs/spinner)."
  ]
};

export default meta;
