import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "text-along-path",
  title: "Text Along Path",
  description:
    "Type set on a curve: a wave, an arch, a ring, or any SVG path you draw. The words can run along it as an endless ribbon, travel with the page scroll, or sit still at the start, middle or end. On a closed path the ribbon meets itself without a seam. It takes your font, pauses under the pointer, offscreen and in hidden tabs, and screen readers hear the words once.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A rotating badge around a call to action", "A headline that flows along a wave in a hero or a footer", "Captions that follow a shape in an illustration or a map"],
  examples: [
    { title: "Text Along Path", controls: ["Shape", "Wave Arch Ring", "Motion", "Loop Scroll Still", "Path"], registry: ["text-along-path"] },
    { title: "Ring badge", controls: [], registry: ["text-along-path"] },
  ],
  registry: ["text-along-path"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The words on the curve." },
        { name: "shape", type: '"wave" | "arch" | "ring"', default: '"wave"', description: "A ready-made curve with its own viewBox. Ignored when path is set." },
        { name: "path / viewBox", type: "string", default: '"0 0 600 150"', description: "Your own SVG path data and the box it is drawn in. A path ending in Z counts as closed." },
        { name: "motion", type: '"loop" | "scroll" | "none"', default: '"loop"', description: "An endless ribbon, words that travel with the page scroll, or still words." },
        { name: "speed", type: "number", default: "40", description: "Ribbon speed in viewBox units per second." },
        { name: "direction", type: '"forward" | "backward"', default: '"forward"', description: "Travel along the path from its start, or back toward it." },
        { name: "separator", type: "string", default: '" · "', description: "Between repeats of the ribbon." },
        { name: "align", type: '"start" | "middle" | "end"', default: '"middle"', description: "Where still words sit on the curve (also where they sit under reduced motion). Words set once that are longer than the curve shrink to fit it." },
        { name: "fontSize", type: "number", description: "Font size in viewBox units. Defaults suit each shape: 28 wave, 34 arch, 26 ring." },
        { name: "showPath", type: "boolean", default: "false", description: "Draw the curve under the words in a faint stroke." },
        { name: "pauseOnHover", type: "boolean", default: "true", description: "Hold the ribbon while a mouse or pen is over it." },
        { name: "paused", type: "boolean", default: "false", description: "Hold the ribbon and the scroll link. Wire it to a visible pause button for a long-running ribbon." },
        { name: "label", type: "string", default: "text", description: "What screen readers hear, once." },
        { name: "className / textClassName / pathClassName", type: "string", description: "On the SVG (give it a width; the height follows the viewBox), the words (weight, tracking, fill) and the drawn curve." },
      ],
    },
  ],
  handles: [
    "Measures the words in your font and repeats them just enough to cover the curve, so the ribbon never shows an end",
    "Nudges the letter spacing on a closed path so a whole number of repeats fits, which hides the seam where the path starts",
    "Maps the text's way through the viewport onto the curve for the scroll mode",
    "Measures again when the fonts finish loading or the size props change",
    "Moves only the start offset in a frame loop that runs while the ribbon is on screen, visible and not paused",
  ],
  states: [
    { state: "Loop", moves: "Words travel along the curve without end", timing: "speed units per second" },
    { state: "Pointer over (loop)", moves: "Holds where it is", timing: "until the pointer leaves" },
    { state: "Scroll", moves: "Words move from the start of the curve to its end as the text crosses the viewport", timing: "with the scroll" },
    { state: "Still, reduced motion", moves: "Words set at align", timing: "none" },
  ],
  worksWith: [
    { slug: "marquee", title: "Marquee", note: "A straight ribbon of any content." },
    { slug: "proximity-text", title: "Proximity Text", note: "A headline that answers the pointer beside a curved caption." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The SVG is an image named by the words (or label), so screen readers hear them once however often the ribbon repeats them. The drawn words can still be selected.",
        "Motion that runs longer than five seconds needs a way to stop it: pass paused from a visible button, as the example does, or use motion=\"none\". Hovering pauses too, and the ribbon stops offscreen, in hidden tabs and under reduced motion.",
      ],
    },
  ],
  whenToUse: ["A short phrase as a graphic: a badge, a flourish in a hero, a caption on a shape."],
  whenNotToUse: ["Anything people must read to act; curved, moving text is slow to read.", "A straight ticker of items: use [Marquee](/docs/marquee)."],
};

export default meta;
