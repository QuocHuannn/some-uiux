import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-heatmap",
  title: "Dither Heatmap",
  description: "The Heatmap's grid with every cell filled by a Bayer pattern whose density follows its value.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Activity by weekday and hour",
    "Any two-axis grid where the pattern is the message"
  ],
  examples: [
    {
      title: "Dither Heatmap",
      controls: [],
      registry: [
        "dither-heatmap"
      ],
    }
  ],
  registry: [
    "dither-heatmap"
  ],
  props: [
    {
      rows: [
        {
          name: "rows / columns / values",
          type: "string[] / string[] / (number | null)[][]",
          description: "As in Heatmap. null is no data, never a zero."
        },
        {
          name: "min / max",
          type: "number",
          default: "0 / highest",
          description: "The scale. Pin max to compare grids."
        },
        {
          name: "cellHeight",
          type: "number",
          default: "28",
          description: "Cell height in px."
        },
        {
          name: "color",
          type: "string",
          default: "accent",
          description: "Any CSS colour."
        },
        {
          name: "onCellSelect",
          type: "(cell, value) => void",
          description: "Click, Enter or Space on a cell."
        },
        {
          name: "columnLabelEvery / legend / format",
          type: "-",
          description: "As in Heatmap."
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
          name: "snap",
          type: "boolean",
          default: "false",
          description: "Snap every cell to whole dots, so the gaps are all one dot wide; cells may then differ by one dot."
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
    "Fills each cell with a Bayer pattern whose density follows its value, in the accent colour.",
    "Treats null as no data: an empty cell, never a zero.",
    "Moves between cells with the arrow keys and announces row, column and value.",
    "Reuses the Heatmap's scale, level and spoken labels."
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
      slug: "heatmap",
      title: "Heatmap",
      note: "The plain CSS grid heatmap with the same props."
    },
    {
      slug: "dither-field",
      title: "Dither field",
      note: "The background whose Bayer step this uses."
    }
  ],
  notes: [],
  whenToUse: [
    "Activity by weekday and hour where the pattern is the message."
  ],
  whenNotToUse: [
    "Exact values per cell: use the plain grid with a tooltip: use [Heatmap](/docs/heatmap).",
    "A grid of status colours: use [Heatmap](/docs/heatmap)."
  ]
};

export default meta;
