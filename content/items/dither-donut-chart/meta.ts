import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-donut-chart",
  title: "Dither Donut Chart",
  description: "Slices as dither cells with a total in the centre and a legend that lists every value and share.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A split of a total into three to six parts",
    "Spend, traffic or runs by agent, model or source"
  ],
  examples: [
    {
      title: "Dither Donut Chart",
      controls: [],
      registry: [
        "dither-donut-chart"
      ],
    }
  ],
  registry: [
    "dither-donut-chart"
  ],
  props: [
    {
      rows: [
        {
          name: "data",
          type: "{ key, label, value, color? }[]",
          description: "One slice each. Zero and missing values are left out of the ring."
        },
        {
          name: "size",
          type: "number",
          default: "240",
          description: "The widest the donut gets, in px."
        },
        {
          name: "thickness",
          type: "number",
          default: "0.34",
          description: "Ring thickness as a share of the radius (0.15 to 0.7)."
        },
        {
          name: "centerLabel / format",
          type: "ReactNode / (v) => string",
          default: "Total / compact",
          description: "Small text over the total, and the value format."
        },
        {
          name: "label",
          type: "string",
          description: "Names the chart for screen readers and the data table caption."
        },
        {
          name: "pitch",
          type: "number",
          default: "4",
          description: "Cell size in CSS px. A whole number of device pixels, so it stays crisp at 1x and 2x."
        },
        {
          name: "Motion",
          type: "-",
          description: "A data change eases for 280ms (slow) with the in-out curve. The first render, a resize and reduced motion are instant."
        }
      ]
    }
  ],
  handles: [
    "Paints each slice in its own colour as dither cells with a vertical fade.",
    "Shows the total in the centre, or the slice you point at or reach with the arrow keys.",
    "Lists every value and share in a legend that also highlights a slice.",
    "Eases slices to new shares over 280ms."
  ],
  states: [
    {
      state: "Data changes",
      moves: "Marks ease from the old values to the new, once",
      timing: "280ms, in-out"
    },
    {
      state: "Pointer or arrow key",
      moves: "Reads the item in a tooltip and announces it",
      timing: "120ms fade"
    },
    {
      state: "Resize",
      moves: "Redraws at the new size, no easing",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Values jump; nothing eases",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "dither-bar-chart",
      title: "Dither bar chart",
      note: "For comparing parts side by side."
    },
    {
      slug: "chart",
      title: "Chart",
      note: "The plain SVG charts."
    }
  ],
  notes: [],
  whenToUse: [
    "A split of a total into three to six parts, with the numbers in a legend."
  ],
  whenNotToUse: [
    "Comparing many parts: bars read faster: use [Dither Bar Chart](/docs/dither-bar-chart).",
    "A single percentage: a progress meter reads faster: use [Progress](/docs/progress)."
  ]
};

export default meta;
