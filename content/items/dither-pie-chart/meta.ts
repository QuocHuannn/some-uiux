import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-pie-chart",
  title: "Dither Pie Chart",
  description: "Ordered Bayer halftone pie with two-tone wedges that grow denser towards the rim, a dotted outer dial with cardinal ticks, and a legend with matching dithered swatches.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Editorial milestone cards and share breakdowns with print-style Bayer halftone wedges",
    "Registry installs, token share by model or traffic splits that read cleanly in light and dark",
    "Standalone pie or donut figures with matching dithered legend swatches",
  ],
  examples: [{ title: "Dither Pie Chart", controls: ["Variant", "Palette", "Dial"], registry: ["dither-pie-chart"] }],
  registry: ["dither-pie-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, value, color?, baseColor? }[]", description: "One slice each. color and baseColor override a slice's two-tone Bayer pair (ink and paper)." },
        { name: "variant", type: '"pie" | "donut"', default: '"pie"', description: "Full wedges from the centre, or a ring with a live centre readout." },
        { name: "palette", type: '"editorial" | "cobalt" | "auto"', default: '"editorial"', description: "Built-in light and dark two-tone presets. auto follows the accent token." },
        { name: "dial", type: "boolean", default: "true", description: "The dotted outer track and four cardinal + ticks at 12, 3, 6 and 9 o'clock." },
        { name: "size / thickness", type: "number / number", default: "268 / 0.42", description: "The widest the figure gets in px, and the ring share (0.18 to 0.65) in donut mode." },
        { name: "matrix", type: "4 | 8", default: "8", description: "Ordered Bayer matrix dimension. 8 gives 64 density steps." },
        { name: "header / eyebrow / headline / totalLabel / footer", type: "ReactNode", description: "Optional editorial card chrome around the figure. Leave them all out for a plain chart." },
        { name: "centerLabel / format", type: "ReactNode / (v) => string", default: "Total / integer", description: "The centre label in donut mode, and the number format of the legend, centre and data table." },
        { name: "activeIndex / onActiveChange", type: "number | null / fn", description: "Control or listen to the hovered, clicked or keyboard-selected slice." },
        { name: "label", type: "string", description: "Names the chart for screen readers and the data table caption." },
        { name: "pitch", type: "number", default: "4", description: "Cell size in CSS px. A whole number of device pixels, so it stays crisp at 1x and 2x." },
        { name: "Motion", type: "-", description: "A data change eases for 280ms (slow) with the in-out curve. The first render, a resize and reduced motion are instant." },
      ],
    },
  ],
  handles: [
    "Fills each wedge with square Bayer cells at the device ratio, ink over paper, with transparent radial dividers.",
    "Frames the pie with an optional dotted dial and four cardinal crosshairs.",
    "Pairs every slice with a matching two-tone swatch, its value, a hairline divider and its share.",
    "Pops the active wedge out along its bisector on hover, click or arrow keys, dims the rest and announces it.",
    "Eases wedges to new shares over 280ms.",
  ],
  states: [
    { state: "Data changes", moves: "Marks ease from the old values to the new, once", timing: "280ms, in-out" },
    { state: "Pointer or arrow key", moves: "Pops the wedge, reads it in a tooltip and announces it", timing: "120ms fade" },
    { state: "Resize", moves: "Redraws at the new size, no easing", timing: "none" },
    { state: "Reduced motion", moves: "Values jump; nothing eases", timing: "0ms" },
  ],
  worksWith: [
    { slug: "dither-donut-chart", title: "Dither donut chart", note: "A minimal single-accent donut with a vertical dither fade." },
    { slug: "stream-funnel", title: "Stream funnel", note: "Shares the Bayer 8x8 craft and the editorial and cobalt palettes." },
  ],
  notes: [],
  whenToUse: [
    "An editorial milestone card or a breakdown of a total into two to six parts.",
    "Share splits where the dithered swatches, dial ticks and wedge focus carry the visual craft.",
  ],
  whenNotToUse: [
    "Comparing many categories side by side: use [Dither Bar Chart](/docs/dither-bar-chart).",
    "A plain single-accent donut with no card: use [Dither Donut Chart](/docs/dither-donut-chart).",
  ],
};

export default meta;
