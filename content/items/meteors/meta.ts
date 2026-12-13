import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "meteors",
  title: "Meteors",
  description: "Thin meteors streaking across a hero at one angle, each at its own pace, already mid-shower on the first frame.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Meteors",
      controls: ["Density", "Low Medium High", "Speed", "1× 2× Still", "Angle", "55° 20° −45°", "Mask", "Radial Top Edges None", "Focus", "Center Band None", "Colour", "Pause"],
      registry: ["meteors"],
    },
  ],
  registry: ["meteors"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the meteors. The root is relative and isolated; size it with className." },
        { name: "count", type: "number", default: "20", description: "Meteors at medium density. Density scales it." },
        { name: "angle", type: "number (deg)", default: "55", description: "Direction of travel from straight down: positive falls to the left, negative to the right. Clamped to ±80." },
        { name: "duration", type: "[number, number] (s)", default: "[3, 9]", description: "Shortest and longest crossing at speed 1. Each meteor picks its own pace in between." },
        { name: "tail", type: "number (px)", default: "64", description: "Tail length." },
        { name: "seed", type: "number", default: "4", description: "Where the meteors start. The same seed draws the same shower on the server and the client." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many meteors." },
        { name: "speed", type: "number", default: "1", description: "Motion multiplier, up to 4. 0 holds a still frame." },
        { name: "color", type: "string", default: "\"foreground\"", description: "A theme token (\"primary\", \"chart-1\"…), a CSS variable (\"--brand\") or any CSS colour." },
        { name: "mask", type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"", default: "\"radial\"", description: "Where it stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content, so meteors do not cross the copy. Stacks with mask. The demo uses \"center\"." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (the meteors still, part way along)." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "Motion", type: "-", description: "One linear CSS keyframe per meteor on transform and opacity. The travel is in container units (cqmax), so a meteor leaves the box at any size." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A dark hero or a release banner that wants a sense of speed.",
    "Empty states and sign-in screens where a little motion keeps the page from feeling static.",
  ],
  whenNotToUse: [
    "Behind body copy without a focus zone: streaks crossing text are hard to read past.",
    "A calm, structured backdrop: use [Grid Pattern](/docs/grid-pattern).",
  ],
};

export default meta;
