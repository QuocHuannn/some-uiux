import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-avatar",
  title: "Agent Avatar",
  description: "A face for your agent: a soft glass head, or a cloud, with glowing eyes that blinks, follows the pointer, leans in while listening, swirls while thinking and speaks with the voice. WebGL2 with a 2D fallback, no libraries.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [],
  examples: [
    {
      title: "Agent Avatar",
      controls: [
        "State",
        "Idle Listening Thinking Speaking Error Happy",
        "Shape",
        "Head Cloud",
        "Eyes",
        "Round (default) Pill Round",
        "Voice",
        "Simulated Microphone",
        "Accent",
        "Play a conversation Follow pointer"
      ],
      registry: [
        "agent-avatar"
      ],
    },
    {
      title: "Variants",
      controls: [
        "Preview",
        "![Agent Avatar preview]"
      ],
      registry: [
        "agent-avatar"
      ],
    },
    {
      title: "Variants 2",
      controls: [],
      registry: [
        "agent-avatar"
      ],
    }
  ],
  registry: [
    "agent-avatar"
  ],
  props: [
    {
      rows: [
        {
          name: "state",
          type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"error\" | \"happy\"",
          default: "\"idle\"",
          description: "Idle breathes, blinks and looks around. Listening cocks the head toward the sound (the pointer side when followPointer is on), grows the eyes taller, draws thin rings converging on the head with the voice and nods with a quick squint on loud peaks. Thinking narrows the eyes up and aside, turns a swirl in the glass and orbits lights round the head. Speaking moves a light bar with the voice and nods on emphasis. Error shakes once with a warm tint; happy smiles with its eyes."
        },
        {
          name: "shape",
          type: "\"head\" | \"cloud\"",
          default: "\"head\"",
          description: "head is the pebble head with a glass visor. cloud is a soft cloud with two glowing pill eyes and no visor; the head renders exactly as before. Every state, the pointer follow, blinks, nods and the shake carry over."
        },
        {
          name: "cloud",
          type: "\"puffs\" | \"soft\" | \"flat\"",
          default: "\"puffs\"",
          description: "Which cloud, when shape is \"cloud\": puffs (six round bumps), soft (one loose blob) or flat (a cartoon cloud on a flat base). Idle, each puff breathes out of phase; listening, it swells with the voice; thinking, the puffs drift and orbit; speaking, it hops and pulses with the voice; error, it greys and shakes."
        },
        {
          name: "eyes",
          type: "\"pill\" | \"round\"",
          default: "\"pill\" on a cloud, \"round\" on the head",
          description: "pill is two tall, bright, softly glowing pills, close together, with no pupils, mouth or brows: expression comes from their shape alone (a blink squashes them to a line, listening makes them taller, thinking narrows them up and aside, error tilts them toward each other, happy curves them into arcs). round is the head's own eyes."
        },
        {
          name: "amplitude",
          type: "number (0-1)",
          description: "Live loudness while listening or speaking (fast attack, slower release). Without it the avatar makes its own speech-like motion."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\" | number",
          default: "\"md\"",
          description: "120, 200 or 300 px wide, or a number. Below 72 px it draws a simplified 2D look with a bigger face (chat headers, lists)."
        },
        {
          name: "hue / accent",
          type: "string (any CSS colour)",
          default: "indigo / violet",
          description: "Eyes, glow and shell tint; rim light, ring and particles. Tokens like var(--primary) work."
        },
        {
          name: "followPointer",
          type: "boolean",
          default: "false",
          description: "The eyes, and a little of the head, follow the pointer anywhere on the page, softly limited. It drifts back to looking around 2.5 s after the pointer stops."
        },
        {
          name: "tone",
          type: "\"auto\" | \"light\" | \"dark\"",
          default: "\"auto\"",
          description: "auto follows the page theme: matte and pale in light, deep with a glowing rim in dark. Force one for a fixed stage."
        },
        {
          name: "renderer",
          type: "\"auto\" | \"webgl2\" | \"2d\"",
          default: "\"auto\"",
          description: "auto uses WebGL2 (a raymarched signed distance field, no libraries) at 72 px and up, and 2D canvas when smaller, when WebGL2 is missing, or after the context is lost."
        },
        {
          name: "label / caption",
          type: "string / ReactNode | boolean",
          default: "\"Agent\" / -",
          description: "The accessible name; the state is appended (\"Agent, listening\") and changes are announced politely. caption shows text under it; true shows the state."
        },
        {
          name: "paused / onReady",
          type: "boolean / (renderer) => void",
          default: "false / -",
          description: "Hold a still pose; called once the first frame is drawn, with the renderer used. The first frame also sets a User Timing mark, agent-avatar:first-frame:<renderer>."
        },
        {
          name: "placeholder",
          type: "ReactNode | false",
          default: "silhouette",
          description: "Shown at the final size until the first frame, server render included, then crossfaded out over 200 ms (instant with reduced motion). The default is a quiet silhouette of the avatar in its tone and hue; pass your own poster, or false for none. A lost WebGL context brings it back until the 2D frame."
        },
        {
          name: "AvatarSilhouette",
          type: "component",
          description: "The resting silhouette on its own, in plain CSS: hue, accent, tone, shape, cloud, eyes and glow. glow={false} drops the halo for a small face in a list (a roster row, a card header)."
        },
        {
          name: "Motion",
          type: "-",
          description: "States blend over about 0.6 s and never cut. One rAF loop, no per-frame allocation, DPR capped at 2. Pauses offscreen, in hidden tabs and when paused; prefers-reduced-motion shows a still pose per state (expression only)."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Voice or call screens where the agent needs a face: listening, thinking and speaking read at a glance.",
    "A friendly presence in onboarding, empty states or an assistant panel.",
    "Small avatars in chat headers and lists; below 72 px it switches to a simpler 2D face."
  ],
  whenNotToUse: [
    "An abstract, faceless voice indicator: use [Voice Orb](/docs/voice-orb).",
    "Inline thinking in a text chat: use [Thinking State](/docs/thinking-state).",
    "As the only status. Keep the caption or live region so the state can be read."
  ]
};

export default meta;
