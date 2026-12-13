import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-build",
  title: "Agent Build",
  description: "Agents build your screen. Give it a real section and a few agent cursors assemble it on a blank canvas: they draw its boxes, type its text, line it up on ruler guides, copy the repeated rows, drop in the images, and then the real, working section fades in and the agents leave.",
  section: "Blocks",
  category: "Agents",
  usedFor: [],
  examples: [
    { title: "Agent Build", controls: ["Speed", "0.5x 1x 2x", "Build again"], registry: ["agent-build"] },
    { title: "A hero", controls: ["Build again"], registry: ["agent-build"] },
    { title: "A plan by hand", controls: [], registry: ["agent-build"] }
  ],

  registry: [
    "agent-build"
  ],
  props: [
    {
      rows: [
        {
          name: "targetrequired",
          type: "ReactNode",
          default: "required",
          description: "The section to build. It renders in place, so the canvas takes its real size, and stays hidden and inert until it goes live."
        },
        {
          name: "plan",
          type: "BuildTask[]",
          default: "derived",
          description: "A plan by hand: box, text, image, icon, guide and duplicate tasks, in px inside the target. Without it the plan is read from the laid-out target."
        },
        {
          name: "agents",
          type: "BuildAgent[]",
          default: "Atlas, Nova, Lumen",
          description: "id, label, model (picks the mark) and color, in the order they join."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Clock speed."
        },
        {
          name: "autoplay",
          type: "boolean",
          default: "true",
          description: "Start when the canvas scrolls into view."
        },
        {
          name: "play",
          type: "boolean",
          description: "Controlled: false pauses, true plays."
        },
        {
          name: "replay",
          type: "number | string",
          description: "Change it to build again from the start."
        },
        {
          name: "onDone",
          type: "() => void",
          description: "After the section is live and the agents have left."
        },
        {
          name: "time",
          type: "number",
          description: "A controlled clock in ms, for video: the frame at that time and no clock of its own."
        },
        {
          name: "onPlan",
          type: "(plan) => void",
          description: "The scheduled plan, e.g. its total length."
        },
        {
          name: "controls",
          type: "boolean",
          default: "true",
          description: "The status line and the Build or Replay button under the canvas."
        },
        {
          name: "pad",
          type: "number",
          default: "24",
          description: "The canvas margin, where the rulers sit."
        },
        {
          name: "How the plan is read",
          type: "-",
          description: "Painted elements become boxes; elements holding only text become typed text; images and large svgs are placed, small svgs pop in as icons. Alike siblings after the first are copied with Alt-drag and retyped. A left edge that texts share in two places becomes a ruler guide they snap to. Each top-level region goes to one agent, at most 56 layers."
        },
        {
          name: "Motion",
          type: "-",
          description: "One clock for everything. Cursors fly on gentle arcs, 280 to 600ms by distance, ease in-out; boxes draw from their corner; text types at 26ms a character (faster for long text); a snap uses the pop spring. Live: the canvas fades on the slow token while the section fades in on the travel token, all inside 760ms; the agents leave one by one, 55ms apart. Transforms, opacity and typed text only. The clock stops off screen and on a hidden tab. Reduced motion: the finished section at once, no canvas."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A landing hero or a reel that shows agents building a real section from your own blocks, then handing over the working UI.",
    "Telling an 'agents build your screen' story once, on a page people scroll through."
  ],
  whenNotToUse: [
    "Agents editing a document or a table together: use [Agent Cursors](/docs/agent-cursors).",
    "Work passing from one agent to the next: use [Handoff Baton](/docs/handoff-baton)."
  ]
};

export default meta;
