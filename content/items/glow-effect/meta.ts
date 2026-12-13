import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glow-effect",
  title: "Glow Effect",
  description: "A soft, blurred glow of colour behind a button or a card that rotates, pulses, breathes or flows, always or only on hover and focus. It keeps the element's outline and bleeds past its edges by the blur. Transform and opacity only, pauses offscreen, still with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Primary call to action",
    "Featured plan",
    "Generate buttons",
    "Hero cards"
  ],
  examples: [
    {
      title: "Glow Effect",
      controls: [
        "Mode",
        "Rotate Pulse Breathe Flow Static",
        "Trigger",
        "Always On hover",
        "Blur",
        "Soft Medium Strong"
      ],
      registry: [
        "glow-effect"
      ],
    },
    {
      title: "Featured card",
      controls: [],
      registry: [
        "glow-effect"
      ],
    }
  ],
  registry: [
    "glow-effect"
  ],
  props: [
    {
      rows: [
        {
          name: "mode",
          type: "\"rotate\" | \"pulse\" | \"breathe\" | \"flow\" | \"static\"",
          default: "\"rotate\"",
          description: "Turn a conic gradient, scale and fade, scale only, slide a wide gradient sideways, or hold still."
        },
        {
          name: "colors",
          type: "string[]",
          default: "GLOW_COLORS",
          description: "Two or more CSS colours. GLOW_COLORS is our accent and three agent colours."
        },
        {
          name: "blur",
          type: "\"soft\" | \"medium\" | \"strong\" | number",
          default: "\"medium\"",
          description: "Blur radius: 8, 16, 28 or your own px."
        },
        {
          name: "scale",
          type: "number",
          default: "1",
          description: "Size of the glow against the wrapper; above 1 it spreads further."
        },
        {
          name: "duration",
          type: "number",
          default: "6 / 3",
          description: "Seconds per loop."
        },
        {
          name: "intensity",
          type: "number",
          default: "0.7 light, 0.8 dark",
          description: "Strength, 0 to 1."
        },
        {
          name: "trigger",
          type: "\"always\" | \"hover\"",
          default: "\"always\"",
          description: "Show it all the time, or only while the wrapper is hovered or holds keyboard focus."
        },
        {
          name: "paused",
          type: "boolean",
          description: "Hold the glow still."
        },
        {
          name: "Placement",
          type: "-",
          description: "First child of a relative wrapper with a stacking context (isolate); the element goes after it. The glow takes the wrapper's radius."
        }
      ]
    }
  ],
  handles: [
    "Paints a blurred glow of colour behind the element that follows it, taking the wrapper's radius and bleeding past its edges.",
    "Moves in one of five ways with `mode`: rotate, pulse, breathe, flow or static.",
    "Colours the glow with `colors`, softens it with `blur`, spreads it with `scale` and sets its strength with `intensity`.",
    "Shows only while the wrapper is hovered or holds keyboard focus with `trigger=\"hover\"`.",
    "Animates transforms and opacity on a layer blurred once, and pauses offscreen, in hidden tabs and with `paused`.",
    "Holds a still glow with reduced motion."
  ],
  states: [
    {
      state: "First render",
      moves: "The glow paints and starts its loop",
      timing: "none"
    },
    {
      state: "Loop",
      moves: "Rotates, pulses, breathes or flows",
      timing: "6s or 3s per loop"
    },
    {
      state: "Hover or focus (trigger hover)",
      moves: "The glow fades in",
      timing: "280ms, ease out"
    },
    {
      state: "Leave",
      moves: "The glow fades out",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "A still glow",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: a glow behind the one primary action on a page."
    },
    {
      slug: "shine-border",
      title: "Shine border",
      note: "Pairs with it: a sheen on the edge instead of a glow behind; pick one per element."
    }
  ],
  notes: [],
  whenToUse: [
    "The one call to action on a hero or an empty state, such as Generate or Start.",
    "A featured plan or card that should stand out from its neighbours."
  ],
  whenNotToUse: [
    "Several elements on one screen: a glow only works when it is the only one.",
    "Status: a glow does not say running, done or failed. Use [Status Dot](/docs/status-dot)."
  ]
};

export default meta;
