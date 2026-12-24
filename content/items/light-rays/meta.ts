import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "light-rays",
  title: "Light Rays",
  description: "Soft beams of light fanning down from the top of a hero, each fading in and swaying on its own slow cycle.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Light Rays",
      controls: ["Density", "Low Medium High", "Speed", "1× 2× Still", "Mask", "Top Radial Edges None", "Focus", "Center Band None", "Colour", "Pause"],
      registry: ["light-rays"],
    },
  ],
  registry: ["light-rays"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the beams. The root is relative and isolated; size it with className. The beams hinge on its top edge." },
        { name: "count", type: "number", default: "7", description: "Beams at medium density. Density scales it." },
        { name: "length", type: "string", default: "\"95%\"", description: "How far the beams reach down, as a CSS length." },
        { name: "cycle", type: "number (s)", default: "14", description: "One beam's fade-in, sway and fade-out at speed 1. Each beam runs 75–125% of it, so they never pulse together." },
        { name: "seed", type: "number", default: "9", description: "Where the beams sit. The same seed draws the same beams on the server and the client." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many beams." },
        { name: "speed", type: "number", default: "1", description: "Motion multiplier, up to 4. 0 holds a still frame." },
        { name: "color", type: "string", default: "var(--su-accent, var(--su-brand, var(--chart-1)))", description: "A theme token (\"primary\", \"chart-1\"…), a CSS variable (\"--brand\") or any CSS colour." },
        { name: "mask", type: "\"top\" | \"radial\" | \"bottom\" | \"edges\" | \"none\"", default: "\"top\"", description: "Where it stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content. Stacks with mask." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (the beams still, part lit)." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "Motion", type: "-", description: "One CSS keyframe per beam on transform (a 1–3° sway) and opacity. No blur filter, no blend mode: the softness is in the gradients." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A launch or announcement hero that wants a little light from above.",
    "Dark sections where a soft source of light gives the content a place to sit.",
  ],
  whenNotToUse: [
    "Behind dense text or tables: moving light under copy tires the eye.",
    "Colour without direction: use [Aurora](/docs/aurora).",
  ],
};

export default meta;
