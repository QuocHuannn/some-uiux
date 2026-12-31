import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "growth-field",
  title: "Growth Field",
  description:
    "A background that grows. A coral-like pattern takes root in the corners, spreads for about fifteen seconds, stops short of your words and then rests. Move the pointer and it plants more along the way. The pattern is not a picture: it is the reaction that draws coral and animal skins in nature, worked out on the GPU, and it finds its own way around whatever you put on it.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["A hero about nature, science, food or anything that takes time", "An empty state or a waiting page that fills itself in", "A closing section that should feel alive but not busy"],
  examples: [
    { title: "Growth Field", controls: [], registry: ["growth-field"] },
    { title: "Patterns and roots", controls: ["Pattern", "Coral Worms Spots", "Roots", "Corners Bottom Edges Everywhere", "Scale", "Grow again"], registry: ["growth-field"] },
  ],
  registry: ["growth-field"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the pattern. The root is relative and isolated; size it and paint its background yourself." },
        { name: "pattern", type: '"coral" | "worms" | "spots"', default: '"coral"', description: "A branching maze, loose strands, or cells that divide. A change grows out of what is there." },
        { name: "roots", type: '"corners" | "bottom" | "edges" | "everywhere"', default: '"corners"', description: "Where it starts and how far it may spread. corners are the bottom left and the top right." },
        { name: "scale", type: "number", default: "1", description: "Size of the pattern, 0.6 to 3." },
        { name: "clear", type: "boolean | { x, y, w, h }", default: "true", description: "Keeps the pattern off your content. true measures the words and controls, line by line; a box in fractions of the field fixes one; false lets it grow everywhere." },
        { name: "interactive", type: "boolean", default: "true", description: "The pointer, or a finger moving sideways, plants more along its path." },
        { name: "seed", type: "number", default: "7", description: "Where the first seeds fall. The same number starts the same way; a new one starts over." },
        { name: "color", type: "string", default: "the theme's accent", description: "A theme token, a CSS variable or any CSS colour. Follows light and dark." },
        { name: "intensity", type: "number", default: "1", description: "Strength, 0 to 1.5. At 1 the pattern is never more than 40% opaque." },
        { name: "speed", type: "number", default: "1", description: "Growth speed, up to 4. 0 holds it." },
        { name: "mask", type: '"radial" | "top" | "bottom" | "edges" | "none"', default: '"none"', description: "Where the pattern stays visible; it fades out elsewhere." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the growth. It also holds offscreen and in hidden tabs, and goes on where it stopped." },
        { name: "className / style", type: "-", description: "On the root, where you set width, height and fill colour." },
      ],
    },
  ],
  handles: [
    "Measures your headline, paragraph and buttons and makes the ground around them barren, so the pattern bends around the copy and stays off it when the words change or wrap differently.",
    "Grows fast at first, slows down and stops. Once it is still, no frame is drawn until someone plants more.",
    "Keeps the grown pattern in place when the box changes size.",
    "Draws smooth outlines and a soft light on every branch from a grid a few pixels coarse.",
    "Shows two faint washes of colour where WebGL2 or float textures are missing.",
  ],
  states: [
    { state: "First shown", moves: "A few islands spread and join", timing: "about 15s, most of it in the first 5" },
    { state: "Pointer moves", moves: "New growth follows its path and settles", timing: "about 7s after the last move" },
    { state: "At rest", moves: "Nothing", timing: "none" },
    { state: "Offscreen, hidden tab, paused, speed 0", moves: "Holds where it is", timing: "none" },
    { state: "Reduced motion", moves: "The grown pattern, shown once; the pointer does nothing", timing: "none" },
  ],
  worksWith: [
    { slug: "contours", title: "Contours", note: "Calm lines like a map, with nothing to grow." },
    { slug: "ink-fluid", title: "Ink Fluid", note: "Soft smoke that answers the pointer and fades again." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas is hidden from screen readers and never takes a click. Text keeps its full contrast because nothing is drawn under it, and with clear turned off the pattern is still at most 40% opaque.",
        "Up and down swipes always scroll the page.",
      ],
    },
    {
      title: "Performance",
      paragraphs: ["While it grows it runs up to 18 small passes a frame on a grid of at most 220,000 cells. Each field holds a graphics context for as long as it is in the page, so keep it to one per page."],
    },
  ],
  whenToUse: ["One generous section with a short message in the middle."],
  whenNotToUse: ["Dense pages, where there is no free ground to grow on.", "Two or more on one page.", "A quiet pattern that never moves: use [Contours](/docs/contours)."],
};

export default meta;
