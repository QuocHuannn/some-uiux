import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "memphis-pattern",
  title: "Memphis Pattern",
  description: "Playful geometric confetti behind your content: squiggles, zigzags, triangles, rings, dot grids, crosses and half discs in your theme colours, with bold outlines. The shapes pop in when the pattern comes into view, bob gently, and leave room for your headline.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Playful marketing hero", "Success or welcome card", "Launch or event banner", "Onboarding and empty states"],
  examples: [
    {
      title: "Memphis Pattern",
      controls: ["Colours", "Theme Pop Mono", "Density", "Low Medium High", "Speed", "1× 2× Still", "Focus", "Center Band None", "Outline Shuffle"],
      registry: ["memphis-pattern"],
    },
    {
      title: "Success card",
      controls: [],
      registry: ["memphis-pattern"],
    },
  ],
  registry: ["memphis-pattern"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the background. The root is relative and isolated; size it with className." },
        { name: "colors", type: "string[]", default: "MEMPHIS_COLORS", description: "Fill colours: theme tokens (\"chart-1\"), CSS variables or CSS colours. Neighbours in a row never share one. The default uses chart-1, chart-3, chart-4 and chart-5." },
        { name: "shapes", type: "MemphisShape[]", default: "all", description: "Which of squiggle, zigzag, triangle, ring, disc, dots, cross and half to use." },
        { name: "outline", type: "boolean", default: "true", description: "Bold outlines in the ink round the filled shapes, and dot grids in the ink." },
        { name: "size", type: "number", default: "1", description: "Size of the shapes and their spacing, 0.5 to 2." },
        { name: "seed", type: "number", default: "4", description: "The scatter. Change it to shuffle." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many shapes. A number is a multiplier from 0.25 to 3." },
        { name: "speed", type: "number", default: "1", description: "Pace of the bob, up to 4. 0 holds the shapes still." },
        { name: "color", type: "string", default: "\"foreground\"", description: "Ink of the outlines and dot grids: a theme token, a CSS variable or any CSS colour." },
        { name: "mask", type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"", default: "\"edges\"", description: "Where it stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content: no shape is placed there and the edge of the zone fades. The default leaves shapes everywhere, so set focus (\"center\" for a centred hero, \"band\" for a row of copy) whenever text sits on the pattern; both demos do." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the motion. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "memphisLayout(…)", type: "function", description: "The seeded scatter, for placing your own shapes on the same grid." },
      ],
    },
  ],
  handles: [
    "Scatters one shape per cell of a jittered grid, leaving about a third of the cells empty, so it looks hand-placed without clumps or gaps.",
    "Keeps the focus zone empty, so a centred headline and its buttons sit on clean background.",
    "Gives each shape its own kind, colour, size and angle from the seed; neighbours along a row never share a colour.",
    "Pops the shapes in one after another, with a little overshoot, the first time the pattern is on screen.",
    "Bobs every shape on its own slow loop (a few px and a few degrees), already mid-motion on the first frame.",
    "Re-lays itself when the box changes size, and on a new seed (Shuffle in the demo).",
  ],
  states: [
    { state: "First view", moves: "Shapes scale in with a slight overshoot, one after another", timing: "0.55s each, 28ms apart" },
    { state: "Idle", moves: "Each shape drifts up to 5px and turns up to 8°, back and forth", timing: "5–10s per swing at 1×" },
    { state: "Still (speed 0)", moves: "Shapes hold where they are", timing: "none" },
    { state: "Offscreen / hidden tab / paused", moves: "Everything holds", timing: "none" },
    { state: "Reduced motion", moves: "The shapes are simply there, still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "confetti", title: "Confetti", note: "Confetti is a burst for a moment; Memphis Pattern is a calm, lasting backdrop in the same spirit." },
    { slug: "grain-texture", title: "Grain Texture", note: "Grain over the pattern gives it a printed, poster feel." },
    { slug: "empty-states", title: "Empty States", note: "A small Memphis card for a first success after an empty screen." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The pattern is decoration: an aria-hidden SVG under your content with pointer events off.",
        "Motion is transform only, on SVG groups, with CSS animations. It pauses offscreen, in hidden tabs and with `paused`; with prefers-reduced-motion it is still.",
        "Use a focus zone (or a solid backing) behind text: bright shapes next to body copy hurt reading.",
        "Cost: one CSS transform loop per shape on SVG groups (about 20 on a wide hero at medium density), measured at about 1% of main-thread time while visible and none offscreen. Higher density or a smaller size multiplies the count.",
      ],
    },
  ],
  whenToUse: [
    "A playful brand moment: a launch, a welcome, a first success, an event page.",
    "Products with a friendly, colourful voice where a calm grid would feel too serious.",
  ],
  whenNotToUse: [
    "Dashboards, settings and anything people work in for hours.",
    "Serious or sensitive contexts (billing errors, security alerts).",
  ],
};

export default meta;
