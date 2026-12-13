import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "effort-control",
  title: "Effort Control",
  description: "A slider with four stops for how hard a model should think. The track warms from cool to hot, sparks drift up at the top two stops, and a readout turns the chosen level into a time estimate, a cost multiplier and credits.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Run settings before a prompt",
    "An agent's default effort",
    "Retry with more thinking",
    "Budget a scheduled batch"
  ],
  examples: [
    { title: "Effort Control", controls: ["Credit estimate", "Disabled"], registry: ["effort-control"] },
    { title: "At Max", controls: [], registry: ["effort-control"] },
    { title: "In a form", controls: [], registry: ["effort-control"] },
    { title: "Your own levels", controls: [], registry: ["effort-control"] },
    { title: "Disabled", controls: [], registry: ["effort-control"] }
  ],
  registry: ["effort-control"],
  props: [
    {
      rows: [
        { name: "value", type: "string", description: "The selected level id; makes the control controlled." },
        { name: "defaultValue", type: "string", default: "\"fast\"", description: "Starting level when uncontrolled. An unknown id falls back to the first level." },
        { name: "onValueChange / onChange", type: "(id: string) => void", description: "Every change, from pointer or keyboard. onChange is the same callback under a form-friendly name." },
        { name: "levels", type: "EffortLevel[]", default: "Fast 1x, Balanced 2x, Deep 4x, Max 8x", description: "Two or more levels in order, each { id, label, description, time, multiplier }." },
        { name: "baseCredits", type: "number", description: "What a 1x run costs. With it the readout adds a credit count; without it only time and multiplier show." },
        { name: "label", type: "ReactNode", description: "Field label above the track and the slider's accessible name." },
        { name: "hint", type: "ReactNode", description: "A muted line below the readout." },
        { name: "name", type: "string", description: "Submits the level id through a hidden input." },
        { name: "disabled", type: "boolean", default: "false", description: "Turns off pointer, keyboard and the hidden input, and dims the track." },
        { name: "aria-label / className / id", type: "string", default: "\"Effort\"", description: "The name when there is no label / classes on the root / the slider id." },
        { name: "Keyboard", type: "-", description: "Arrows step one level, Home and End go to the ends. The value is spoken as words (level, multiplier, time, credits) and the description is tied on with aria-describedby." }
      ]
    }
  ],
  handles: [
    "Snaps to its stops by dragging, tapping the track or clicking a label, inside a 36px recessed channel.",
    "Heats up from slate through amber to a red top stop, with a pixel texture in the fill and sparks above the handle at the hot end.",
    "Shows the level, multiplier, time and a rolling credit count in a readout that never changes height.",
    "Works with arrows, Home and End, with a visible focus ring on the handle.",
    "Runs controlled or uncontrolled, and submits the level id with a form through name.",
    "Disables pointer, keyboard and the hidden input together."
  ],
  states: [
    { state: "First render", moves: "Nothing moves; no sparks below Deep", timing: "none" },
    { state: "Drag", moves: "Handle and fill follow the pointer exactly, then spring into the nearest stop", timing: "1:1 drag, spring settle" },
    { state: "Pick a level", moves: "The handle glides, the readout updates and credits roll", timing: "spring ~410ms, credits 280ms, colour 120ms" },
    { state: "Reach the top stop", moves: "A ring pulses out from the handle and the multiplier turns red", timing: "420ms ease out" },
    { state: "Deep or Max", moves: "The fill shimmers and sparks rise, more and hotter at Max", timing: "continuous while held" },
    { state: "Reduced motion", moves: "No sparks, pulse or glide; everything updates at once", timing: "0ms" }
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "For a continuous value or range." },
    { slug: "segmented-control", title: "Segmented Control", note: "Plain modes without a cost readout." }
  ],
  notes: [],
  whenToUse: [
    "Choosing how much reasoning a run may spend before it starts, with its time and cost visible.",
    "A saved default effort for a project, workspace or template."
  ],
  whenNotToUse: [
    "A continuous value or range: use [Slider](/docs/slider).",
    "A few plain modes with no cost to show: use [Segmented Control](/docs/segmented-control)."
  ]
};

export default meta;
