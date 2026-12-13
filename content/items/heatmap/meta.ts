import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "heatmap",
  title: "Heatmap",
  description: "A grid of values on two axes, such as weekday by hour. Each cell mixes your accent into the track by its value, so the pattern shows at a glance in light and dark.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Agent runs by weekday and hour",
    "Tokens by region and month",
    "Errors by service and day",
    "Any two-axis count where the pattern matters more than the exact number"
  ],
  examples: [
    {
      title: "Heatmap",
      controls: [],
      registry: [
        "heatmap"
      ],
    },
    {
      title: "Any accent",
      controls: [],
      registry: [
        "heatmap"
      ],
    },
    {
      title: "Empty cells and a pinned scale",
      controls: [],
      registry: [
        "heatmap"
      ],
    },
    {
      title: "Follow the active cell",
      controls: [],
      registry: [
        "heatmap"
      ],
    }
  ],
  registry: [
    "heatmap"
  ],
  props: [
    {
      rows: [
        {
          name: "rows / columnsrequired",
          type: "string[]",
          default: "required",
          description: "The two axes: one label per row, top to bottom, and per column, left to right."
        },
        {
          name: "valuesrequired",
          type: "(number | null)[][]",
          default: "required",
          description: "values[row][column]. null or a missing value is no data: an empty cell and a spoken no data."
        },
        {
          name: "labelrequired",
          type: "string",
          default: "required",
          description: "Names the grid for assistive tech."
        },
        {
          name: "min / max",
          type: "number",
          default: "0 / highest",
          description: "The ends of the scale. Pin max to compare several grids with the same colours."
        },
        {
          name: "format",
          type: "(n) => string",
          default: "grouped integers",
          description: "The text of a value, in the legend and for screen readers."
        },
        {
          name: "columnLabelEvery",
          type: "number",
          default: "1",
          description: "Show only every nth column label. The full name is still read out."
        },
        {
          name: "legend",
          type: "boolean",
          default: "true",
          description: "The Less to More strip under the grid."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "Cell height, 20 or 28 px."
        },
        {
          name: "narrow",
          type: "{ bucket, below?, columnLabelEvery?, aggregate? }",
          description: "Under `below` px (480) merge every `bucket` columns into one, so 24 hours fit as 12 two-hour columns without scrolling. aggregate: sum (default), mean or max. Labels then count buckets. A pinned max applies to the merged values."
        },
        {
          name: "minCellWidth",
          type: "number",
          default: "22",
          description: "The narrowest a column gets, in px, before the grid scrolls sideways."
        },
        {
          name: "active / onActiveChange",
          type: "HeatCell | null / HeatActive | null",
          description: "The cell that is pointed at or focused, as shown. onActiveChange also gets the source columns it covers (from, to) and its value."
        },
        {
          name: "onCellSelect",
          type: "(cell, value) => void",
          description: "Enter, Space or a click on a cell."
        },
        {
          name: "Colour",
          type: "color-mix",
          description: "The accent (--su-accent, else --primary) mixed into --muted by value: 12% for the smallest value up to 100% for the top. 0 and no data stay on the track."
        },
        {
          name: "Keyboard",
          type: "grid",
          description: "One tab stop. Arrow keys move one cell, Home and End the row ends, Ctrl and Home or End the corners, Page Up and Page Down the column ends. Each cell is read out as row, column and value."
        },
        {
          name: "Motion",
          type: "colour",
          description: "Pointing at or focusing a cell rings it and brightens its labels in 120 ms, colour only. Nothing plays on first render."
        }
      ]
    }
  ],
  handles: [
    "Mixes the accent into the track by each value, so the colours follow light and dark and your accent without a palette.",
    "Pins the top of the scale with max so two grids can be compared, or follows the highest value when you leave it out.",
    "Shows a missing value as an empty cell, never as the lowest colour, and says no data to a screen reader.",
    "Moves between cells with the arrow keys from one tab stop, with Home, End, Page Up and Page Down, and reads out the row, the column and the value.",
    "Rings the cell you point at or focus and brightens its two labels, with colour only.",
    "Scrolls sideways under a minimum column width instead of squashing the cells on a phone."
  ],
  states: [
    {
      state: "Point or focus",
      moves: "The cell is ringed and its row and column labels brighten",
      timing: "120ms, colour only"
    },
    {
      state: "No data",
      moves: "The cell is an empty track colour, announced as no data",
      timing: "none"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Colour changes land at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Switch the period or the metric the grid shows."
    },
    {
      slug: "animated-number",
      title: "Animated numberA headline that follows the active cell.",
      note: ""
    },
    {
      slug: "chart",
      title: "Chart",
      note: "A trend line beside the grid for the same data."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
