import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ripple",
  title: "Ripple",
  description: "Concentric rings breathing out from the centre, to point at a logo, an avatar or a waiting state.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Ripple",
      controls: ["Density", "Low Medium High", "Speed", "1× 2× Still", "Mask", "None Radial Top Bottom", "Colour", "Pause"],
      registry: ["ripple"],
    },
  ],
  registry: ["ripple"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the rings. The rings centre on the root, so lay the hub out in the middle. Size the root with className." },
        { name: "size", type: "number (px)", default: "210", description: "Diameter of the innermost ring." },
        { name: "gap", type: "number (px)", default: "70", description: "Added to the diameter per ring." },
        { name: "count", type: "number", default: "8", description: "Rings at medium density (up to 16). Each is fainter than the one inside it." },
        { name: "cycle", type: "number (s)", default: "2.4", description: "One breath at speed 1. The wave reaches each ring 80 ms after the one inside it." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many rings." },
        { name: "speed", type: "number", default: "1", description: "Motion multiplier, up to 4. 0 holds a still frame." },
        { name: "color", type: "string", default: "\"foreground\"", description: "A theme token (\"primary\", \"chart-1\"…), a CSS variable (\"--brand\") or any CSS colour." },
        { name: "mask", type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"", default: "\"none\"", description: "An extra fade on top of the rings' own (they always fade out before every edge of the box)." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content. Stacks with mask." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (the rings at rest)." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "Motion", type: "-", description: "One CSS keyframe per ring on transform only (scale 1 → 0.9 → 1)." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A hub in the middle of a section: an app icon, an avatar, a connect or pairing state.",
    "Waiting screens where slow, regular motion says that something is listening.",
  ],
  whenNotToUse: [
    "Showing real progress: use [Progress](/docs/progress) or a status line.",
    "Full-width heroes with copy on the left: the rings want a centre.",
  ],
};

export default meta;
