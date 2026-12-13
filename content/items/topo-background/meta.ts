import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "topo-background",
  title: "Topo Background",
  description: "A living contour map behind your content. Seeded terrain drifts slowly, every fifth line is heavier with its elevation printed on it, and the labels keep clear of your copy. Move the pointer to raise a hill; click to send a ripple.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Hero background", "CTA band", "Analytics or map product landing", "Empty dashboard backdrop"],
  examples: [
    {
      title: "Topo Background",
      controls: ["Density", "Low Medium High", "Speed", "1× 3× Still", "Mask", "Edges Radial Top Bottom None", "Focus", "None Center Band", "Colour", "Elevations Hill and ripple Pause"],
      registry: ["topo-background"],
    },
    { title: "CTA band", controls: [], registry: ["topo-background"] },
  ],
  registry: ["topo-background"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the map. The root is relative and isolated; size it with className." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many contour lines: denser draws them closer together." },
        { name: "speed", type: "number", default: "1", description: "Drift speed, up to 4. 0 holds the terrain still (the hill and ripples still move)." },
        { name: "color", type: "string", default: "\"foreground\"", description: "A theme token, a CSS variable or any CSS colour, for the lines and the labels." },
        { name: "mask", type: "\"edges\" | \"radial\" | \"top\" | \"bottom\" | \"none\"", default: "\"edges\"", description: "Where the map stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A larger quiet zone behind your content, on top of `clear`." },
        { name: "intensity", type: "number", default: "1", description: "Line and label strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the map. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "interactive", type: "boolean", default: "true", description: "A hill rises under a mouse pointer and follows it; a click or tap that isn't on a link, button or field sends a ripple." },
        { name: "labels", type: "boolean", default: "true", description: "Elevations on the index contours, upright, off steep stretches, never under the content." },
        { name: "clear", type: "boolean", default: "true", description: "Fades the lines out softly under your content (each line of text, its buttons and media), so copy stays readable on the map." },
        { name: "seed", type: "number", default: "26", description: "Seed for the terrain, so a page always opens on the same map." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "Motion", type: "-", description: "Canvas. The terrain is sampled on a 12px grid and traced with marching squares; the drift alone paints at half rate, anything following the hand gets every frame. Stops offscreen, in hidden tabs, paused and with reduced motion (one still map)." },
      ],
    },
  ],
  handles: [
    "Draws seeded terrain as contour lines, every fifth one heavier, in one theme colour.",
    "Drifts the terrain slowly, painting at half rate while nothing else moves.",
    "Prints elevations on the heavier lines, upright and spaced out, with the line broken under each number, and keeps them clear of the content laid over it.",
    "Fades the lines out softly under the content laid over it, so copy stays readable.",
    "Raises a hill under a mouse pointer that glides after it and sinks when the pointer leaves.",
    "Sends a ring of crests through the terrain on a click or tap, ignoring clicks on links, buttons and fields.",
    "Follows light and dark, redraws on resize, and stops offscreen, in hidden tabs and when paused.",
  ],
  states: [
    { state: "Drift", moves: "The terrain slides and slowly changes shape", timing: "30fps" },
    { state: "Pointer over", moves: "A hill rises where the pointer came in and follows it", timing: "rises in about 0.5s" },
    { state: "Pointer leaves", moves: "The hill sinks", timing: "about 0.5s" },
    { state: "Click or tap", moves: "A train of rings spreads out and fades", timing: "1.8s" },
    { state: "Paused / offscreen / hidden tab", moves: "The map holds", timing: "none" },
    { state: "Reduced motion", moves: "One still map, no hill or ripple", timing: "0ms" },
  ],
  worksWith: [
    { slug: "node-field", title: "Node Field", note: "Another interactive canvas background; Topo is calmer and reads as terrain." },
    { slug: "grid-pattern", title: "Grid Pattern", note: "For a still, technical texture instead of a moving map." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The map is decorative: aria-hidden and pointer-transparent, so the content above keeps every click and focus. The hill and ripple listen on the root and ignore links, buttons and fields.",
        "Touch has no hover, so on phones there is no hill; a tap still sends a ripple. With prefers-reduced-motion the map is still and does not react.",
      ],
    },
  ],
  whenToUse: ["A calm, living texture behind a hero or a CTA, especially for maps, analytics or exploration products."],
  whenNotToUse: [
    "Behind long reading: moving lines under text draw the eye.",
    "A still, crisp texture: use [Grid Pattern](/docs/grid-pattern).",
  ],
};

export default meta;
