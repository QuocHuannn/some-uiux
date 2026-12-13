import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gradient-floor",
  title: "Gradient Floor",
  description: "A lit floor that rises from the bottom edge of a hero or a scene, in your accent colours. Two soft layers drift and breathe, and pulse(x) sends a wave across it from a ref or from any other piece. Click the preview to send one.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Gradient Floor",
      controls: [
        "Speed",
        "1× 2× Still",
        "Mask",
        "Radial Top Bottom Edges None",
        "Focus",
        "Center Band None",
        "Colour",
        "Height",
        "Low Medium Tall",
        "Pause",
        "Send a wave"
      ],
      registry: [
        "gradient-floor"
      ],
    }
  ],
  registry: [
    "gradient-floor"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "Content drawn above the background. The root is relative and isolated; size it with className."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Motion multiplier, up to 4. 0 holds a still frame."
        },
        {
          name: "color",
          type: "string | [string, string]",
          default: "indigo, violet",
          description: "One or two colours, one per layer: theme tokens, CSS variables or any CSS colour."
        },
        {
          name: "mask",
          type: "\"none\" | \"radial\" | \"top\" | \"bottom\" | \"edges\"",
          default: "\"none\"",
          description: "Where it stays visible. The floor is already anchored to the bottom edge, so it needs no mask by default."
        },
        {
          name: "focus",
          type: "\"center\" | \"band\" | \"none\"",
          default: "\"none\"",
          description: "A quiet zone behind your content: the pattern fades out there so body copy stays at AA contrast. Stacks with mask. The demos use \"center\"."
        },
        {
          name: "intensity",
          type: "number",
          default: "1",
          description: "Overall strength, 0 to 1.5."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (a still, composed frame)."
        },
        {
          name: "className / style",
          type: "-",
          description: "On the root."
        },
        {
          name: "height",
          type: "number",
          default: "0.6",
          description: "How far the floor rises, as a fraction of the box (0.2 to 1)."
        },
        {
          name: "channel",
          type: "string",
          description: "Only pulseGradientFloors(x, strength, channel) calls with the same channel reach this floor. Without it, every floor hears every call."
        },
        {
          name: "ref",
          type: "Ref<{ pulse(x?, strength?) }>",
          description: "pulse sends one wave: x is 0 (left) to 1 (right), strength 0 to 2."
        },
        {
          name: "pulseGradientFloors",
          type: "(x?, strength?, channel?) => void",
          description: "A function export: sends a wave to the floors on the page from any piece, with no ref to pass around."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS keyframes (transform only, no blur filter) for the drift, and one short Web Animation per wave, capped at 8 at once: no per-frame JavaScript and no React re-render per pulse. It pauses offscreen and in hidden tabs. Reduced motion draws the still floor and ignores pulses."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A lit surface under a hero, a product scene or a footer call to action, in your accent colours.",
    "A scene that reacts to events: send a wave with pulse(x) on a keystroke, a send or a success."
  ],
  whenNotToUse: [
    "Full-page or behind long text: a bright floor competes with reading, keep it to the bottom third.",
    "A quieter drifting backdrop that fills the whole box: use [Aurora](/docs/aurora)."
  ]
};

export default meta;
