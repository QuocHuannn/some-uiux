import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "isometric-grid",
  title: "Isometric Grid",
  description: "Isometric graph paper behind your content: a 30° lattice of lines, triangles or dots, with a few outlined blocks standing on it. The blocks rise in when the grid comes into view and, if you like, move to a new spot now and then, keeping clear of your headline.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Infrastructure or platform hero", "Plan and pricing cards", "Architecture or developer docs header", "Feature section about building blocks"],
  examples: [
    {
      title: "Isometric Grid",
      controls: ["Variant", "Lines Triangles Dots", "Density", "Low Medium High", "Blocks", "None 6 12", "Focus", "Center Band None", "Accent", "Move blocks Pause"],
      registry: ["isometric-grid"],
    },
    {
      title: "Plan cards",
      controls: [],
      registry: ["isometric-grid"],
    },
  ],
  registry: ["isometric-grid"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the background. The root is relative and isolated; size it with className." },
        { name: "variant", type: "\"lines\" | \"triangles\" | \"dots\"", default: "\"lines\"", description: "lines: the two 30° families, a field of diamonds. triangles: adds the verticals, true isometric paper. dots: only the lattice points." },
        { name: "cell", type: "number", default: "26", description: "Edge of one lattice cell in px, before density." },
        { name: "blocks", type: "number | IsoBlock[]", default: "6", description: "How many blocks to place (seeded, at least two tiles apart, out of the focus zone), or your own list of { col, row, height, accent }. 0 for none. A list is painted back to front, so blocks may touch and stack." },
        { name: "accent", type: "string", default: "\"var(--su-brand, var(--chart-1))\"", description: "Colour of the accent blocks: a theme token, a CSS variable or any CSS colour." },
        { name: "lit", type: "number", default: "1", description: "How many placed blocks take the accent." },
        { name: "rotate", type: "boolean | number", default: "false", description: "Move one block to a new diamond every 3.5 s (or every n seconds), divided by speed." },
        { name: "strokeWidth", type: "number", default: "1", description: "Line width in px, for the lattice and the block edges." },
        { name: "seed", type: "number", default: "3", description: "Where the placed blocks stand." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "Smaller cells as it rises. A number is a multiplier from 0.25 to 3." },
        { name: "speed", type: "number", default: "1", description: "Pace of the block moves, up to 4. 0 holds them." },
        { name: "color", type: "string", default: "\"foreground\"", description: "Ink of the lattice and the plain blocks: a theme token, a CSS variable or any CSS colour." },
        { name: "mask", type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"", default: "\"radial\"", description: "Where it stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content: the lattice fades there and no block is placed in it. The demo uses \"center\"." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the motion. It also holds offscreen, in hidden tabs and with prefers-reduced-motion (the blocks are simply there)." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "diamondCenter / prismFaces / placeBlocks", type: "functions", description: "The lattice geometry, for drawing your own shapes on the same grid." },
      ],
    },
  ],
  handles: [
    "Draws the whole lattice as one SVG pattern, so it costs the same at any size and stays sharp at any zoom.",
    "Stands blocks on lattice diamonds: a top and two sides at three strengths of the ink, hairline edges, one or more in the accent.",
    "Places blocks two tiles apart and out of the focus zone, so they never sit under a centred headline or overlap each other.",
    "Raises the blocks in one after another the first time the grid is on screen.",
    "With `rotate`, fades one block out and brings it back on a free diamond every few seconds.",
    "Takes your own block list for a fixed picture: a staircase for plan tiers, a cluster for a product mark.",
  ],
  states: [
    { state: "First view", moves: "Blocks rise 10px and fade in, one after another", timing: "0.7s each, 90ms apart" },
    { state: "Moving (rotate)", moves: "One block fades out and sinks, then fades in on a new diamond", timing: "0.6s out, 0.6s in, every 3.5s at 1×" },
    { state: "Offscreen / hidden tab / paused", moves: "Everything holds; the rise waits until it is on screen", timing: "none" },
    { state: "Reduced motion", moves: "The blocks are there from the start and do not move", timing: "0ms" },
  ],
  worksWith: [
    { slug: "cube-field", title: "Cube Field", note: "Cube Field fills the box with shaded cubes that spring under the pointer; Isometric Grid is quiet paper with a few blocks." },
    { slug: "grid-pattern", title: "Grid Pattern", note: "The square version of this backdrop, for flat layouts." },
    { slug: "perspective-grid", title: "Perspective Grid", note: "A floor running to a horizon, when you want depth rather than an axonometric view." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The background is decoration: an aria-hidden layer under your content with pointer events off.",
        "In dark mode the block faces and edges are drawn about 2.2 times stronger (the --su-iso-k custom property), since faint faces disappear into a dark lattice. Override --su-iso-k on the root to tune it.",
        "Motion is transform and opacity on a handful of SVG groups. There is no animation loop; a single timer runs only while the grid is on screen and moving.",
      ],
    },
  ],
  whenToUse: [
    "A hero or section about infrastructure, platforms or building blocks, where a technical, drafted feel fits.",
    "Plan or feature cards that need a small picture of growth: your own block list stacks higher per tier.",
  ],
  whenNotToUse: [
    "A backdrop that reacts to the pointer: use [Cube Field](/docs/cube-field).",
    "Behind dense tables or forms: the diagonals fight the real borders.",
  ],
};

export default meta;
