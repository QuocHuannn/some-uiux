import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "small-multiples",
  title: "Small Multiples",
  description:
    "A grid of small line charts, one per product, region or plan, built to be read as one chart. A single crosshair moves through every panel at once, the y scale switches between each panel's own range and one shared range from zero with every axis and line springing to its new place, panels re-sort by latest value, growth or name and glide to their new cells, a dashed ghost of the combined total sits behind each line for context, and flat trends can be dimmed so the movers stand out.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Revenue or usage by product line, region or plan over the same months",
    "Spotting which segments grow, shrink or stall without a tangle of overlapping lines",
    "Reading every segment's value for the same period with one crosshair",
  ],
  examples: [
    { title: "Small Multiples", controls: [], registry: ["small-multiples"] },
    { title: "Weekly, shared scale", controls: [], registry: ["small-multiples"] },
    { title: "Edge cases", controls: ["Data"], registry: ["small-multiples"] },
  ],
  registry: ["small-multiples"],
  props: [
    {
      rows: [
        { name: "series", type: "{ id, name, values }[]", default: "required", description: "One panel per series. ids keep a panel across sorts; values has one number per period, oldest first." },
        { name: "periods", type: "{ short, long }[]", default: "required", description: "The shared x axis. short goes into the growth line (\"vs Nov 2025\"), long into the readout, the table and announcements." },
        { name: "title / description", type: "ReactNode", default: "\"Revenue by product line\"", description: "Heading and the line under it." },
        { name: "seriesLabel", type: "string", default: "\"Series\"", description: "What one panel's line is, in the key." },
        { name: "sort / defaultSort / onSortChange", type: "\"latest\" | \"growth\" | \"name\"", default: "\"latest\"", description: "Panel order: largest latest value, fastest growth, or alphabetical." },
        { name: "scale / defaultScale / onScaleChange", type: "\"independent\" | \"shared\"", default: "\"independent\"", description: "Each panel fitted to its own range (compare shape) or every panel from zero on one range (compare size)." },
        { name: "dimFlat / defaultDimFlat / onDimFlatChange", type: "boolean", default: "true", description: "Fade panels whose growth is under flatThreshold. They are labelled Steady as well." },
        { name: "flatThreshold", type: "number", default: "0.05", description: "Growth under this absolute share counts as flat." },
        { name: "growthLag", type: "number", default: "12", description: "Periods between the latest value and the one growth compares with; 12 on monthly data is year over year." },
        { name: "formatValue / formatTick", type: "(v) => string", default: "compact numbers", description: "Values in headings, the readout and read aloud; tick labels in each panel's gutter (defaults to formatValue)." },
        { name: "onIndexChange", type: "(index: number | null) => void", description: "The crosshair's period, or null when it clears and the latest values show again." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Springs every panel's y domain on one critically damped spring when the scale switches; lines, areas, gridlines and tick labels follow it, and the outgoing ticks fade as the new ones arrive",
    "Glides every panel to its new cell when the order changes, borders included, so the grid lines travel with the panels",
    "Shows the crosshair where it is needed the first time, then glides it between periods; the dot rides each line",
    "Draws each panel in a fixed 100-unit box that stretches to fit, with strokes that keep their width, so a resize redraws nothing",
    "Four columns from a 640px container, two below, with plot heights stepping down as it narrows",
  ],
  states: [
    { state: "Scale switch", moves: "Axes slide, lines reshape, ticks cross-fade", timing: "spring, about 450ms, no overshoot" },
    { state: "Sort", moves: "Panels glide to their new cells", timing: "glide, about 410ms" },
    { state: "Crosshair", moves: "Appears in place, then glides between periods in every panel", timing: "180ms ease-out" },
    { state: "Fade steady", moves: "Steady panels fade to 45%; borders stay crisp", timing: "180ms" },
    { state: "Empty", moves: "A dashed note instead of the grid", timing: "instant" },
    { state: "Reduced motion", moves: "Rescale, reorder and crosshair are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "Two or three series read against each other on one plot." },
    { slug: "spark-chart", title: "Spark Chart", note: "A single trend beside a number." },
    { slug: "horizon-chart", title: "Horizon Chart", note: "Many more rows of deviation from a baseline in less height." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The grid is one tab stop. Focusing it with the keyboard puts the crosshair on the latest period; Left and Right move it one period in every panel, Page Up and Page Down twelve, Home and End go to the first and latest, Escape clears it.",
        "Each keyboard step says the period, the combined total and which series leads. Sort, scale and dim changes are spoken too. For screen readers there is also a hidden table, kept in the panel order, with each series' value at the chosen period, its growth and whether it is rising, falling or flat.",
        "Each panel shows its direction twice, as an arrow and as a percentage with a real minus sign, and stalled panels carry the word Steady, so fading them is never the only cue.",
      ],
    },
    {
      title: "The ghost line",
      paragraphs: ["The dashed line is the sum of every series, fitted to its own range in each panel. It shows the overall shape to compare against, not a size."],
    },
  ],
  whenToUse: [
    "Four to twelve series of the same measure over the same periods, all to be read at once.",
    "When the question is which segments move differently from the rest.",
  ],
  whenNotToUse: [
    "Two or three series to read against each other precisely: use Chart.",
    "Twenty or more rows of deviation from a baseline: use Horizon Chart.",
    "One trend beside a figure in a tile or a table cell: use Spark Chart.",
    "When exact values matter more than shape: use Data Table.",
  ],
};

export default meta;
