import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "path-marquee",
  title: "Path Marquee",
  description:
    "Cards, images or chips that loop along a curve: a wave, an arc, an oval or an SVG path you draw. Each item keeps its own size and spacing, so a phone shows fewer of them rather than a pile. Items turn with the curve or stay upright, and on an oval the near side comes forward. It has a Pause button, holds under the pointer and on focus, and stops offscreen and in hidden tabs.",
  section: "Components",
  category: "Effects",
  usedFor: ["A row of products drifting across a shop hero", "A carousel of picks seen from above on an oval", "Badges or partner tiles that follow an illustration's line"],
  examples: [
    { title: "Path Marquee", controls: ["Shape", "Wave Arc Oval", "Turn with the curve Show the curve"], registry: ["path-marquee"] },
    { title: "Oval with depth", controls: [], registry: ["path-marquee"] },
  ],
  registry: ["path-marquee"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The items to loop. Each child is one item, laid out at its own width." },
        { name: "shape", type: '"wave" | "arc" | "oval"', default: '"wave"', description: "A ready-made curve with its own viewBox. The oval is closed, so the loop has no ends. Ignored when path is set." },
        { name: "path / viewBox", type: "string", default: '"0 0 800 280"', description: "Your own SVG path data and the box it is drawn in. The marquee takes the box's aspect ratio. A path ending in Z is closed." },
        { name: "speed", type: "number", default: "40", description: "Steady speed along the curve, in px per second." },
        { name: "reverse", type: "boolean", default: "false", description: "Travel toward the start of the curve." },
        { name: "gap", type: "number", default: "24", description: "Space between items along the curve, in px. On a closed curve it grows a little so whole sets meet without a seam." },
        { name: "rotate", type: "boolean", default: "true", description: "Turn each item with the curve, never past sideways, so nothing hangs upside down on the far side of an oval. Off keeps them upright, which suits photos and text-heavy cards." },
        { name: "depth", type: "boolean", default: "false", description: "Items lower in the box come forward: larger and stacked on top. Made for an oval seen from above." },
        { name: "fade", type: "boolean", default: "true", description: "On an open curve, items fade into the left and right edges of the box instead of sliding off it." },
        { name: "showPath", type: "boolean", default: "false", description: "Draw the curve in a faint dashed stroke. Style it with pathClassName." },
        { name: "pauseOnHover", type: "boolean", default: "true", description: "Hold the loop while a mouse or pen is over it. Focus inside an item always holds it." },
        { name: "paused", type: "boolean", description: "Hold the loop (a controlled pause). Without it, the Pause button keeps its own state." },
        { name: "still", type: "boolean", default: "false", description: "Lay one set of items still along the curve. Reduced motion does this on its own." },
        { name: "controls", type: '"start" | "end" | false', default: '"end"', description: "Where the Pause button sits above the curve, or false for none. Without one, give people another way to stop the loop." },
        { name: "controlsLabel", type: "string", default: '"marquee"', description: 'Completes the button\'s screen-reader name: "Pause lamp carousel".' },
        { name: "list", type: "boolean", default: "false", description: "Render the items as a list, so screen readers count them." },
        { name: "label", type: "string", description: "Names the group for screen readers." },
        { name: "className / pathClassName", type: "string", description: "On the root (give it a width; the height follows the viewBox) and on the drawn curve." },
      ],
    },
  ],
  handles: [
    "Samples the curve once into a polyline in px, so each frame only writes transforms",
    "Lays items out by their measured widths plus the gap, and adds just enough copies to cover the curve",
    "Stretches the spacing on a closed curve so a whole number of sets fits, which hides the seam",
    "Measures again on resize, when the items change size and when the fonts load",
    "Glides a focused item to the middle of the curve the short way round",
  ],
  states: [
    { state: "Loop", moves: "Items travel along the curve without end", timing: "speed px per second" },
    { state: "Pointer over, focus inside, paused", moves: "Holds where it is", timing: "until released" },
    { state: "Item focused", moves: "Glides that item to the middle of the curve, then holds", timing: "420 ms" },
    { state: "Offscreen, hidden tab", moves: "Stops, and picks up from the same place", timing: "none" },
    { state: "Still, reduced motion", moves: "One set laid along the middle of the curve (evenly round an oval)", timing: "none" },
  ],
  worksWith: [
    { slug: "marquee", title: "Marquee", note: "A straight row or column of the same kind of content." },
    { slug: "text-along-path", title: "Text Along Path", note: "Words on a curve beside a curve of items." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Only the first set of items is read by screen readers and reached with Tab; the copies that fill the curve are hidden and inert. With list, screen readers count the items.",
        "Tabbing to an item holds the loop and brings the item to the middle of the curve, so it is never focused out of sight. The Pause button meets WCAG 2.2.2 for motion longer than five seconds; the loop also holds under the pointer and stops offscreen and in hidden tabs.",
        "Reduced motion shows one set still along the curve. Keep the set short enough to fit the curve on a phone, or items at the ends will sit past it.",
      ],
    },
  ],
  whenToUse: ["A handful of visual items as decoration in a hero, a shop front or a footer, where following them is optional."],
  whenNotToUse: ["Content people must read or compare: use a grid.", "A straight ticker: use [Marquee](/docs/marquee)."],
};

export default meta;
