import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "radar-chart",
  title: "Radar Chart",
  description: "Several profiles over the same axes as polygons on a shared scale: ring gridlines with their values, axis labels that wrap and anchor by side, a dot per value, legend buttons to hide or emphasise a series, arrow keys or hover to read one axis across every series, and a screen-reader table.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Eval pass rates per capability for two or three models",
    "A model against a launch bar drawn as a dashed target",
    "Agent quality scores across rubric criteria",
    "Any few profiles over the same five to ten measures on one scale",
  ],
  examples: [{ title: "Radar Chart", controls: ["Models", "Scale", "Launch bar"], registry: ["radar-chart"] }],
  registry: ["radar-chart"],
  props: [
    {
      rows: [
        { name: "axes", type: "RadarAxis[]", default: "required", description: "{ key, label } clockwise from the top. Labels wrap to two lines and anchor by side." },
        { name: "series", type: "RadarSeries[]", default: "required", description: "{ key, label, values, color?, dashed? }; values in axis order, null for none. dashed draws an unfilled outline (a target or baseline)." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "min / max", type: "number", default: "0 / a round number over the data", description: "The values at the centre and the outer ring. Pin them to compare charts or zoom into a band (50 to 100%)." },
        { name: "levels", type: "number", default: "4", description: "The number of rings; the inner ones carry their value on the top spoke." },
        { name: "format", type: "(n) => string", default: "up to one decimal", description: "A value as text on the rings, in the tooltip and the table." },
        { name: "fill", type: "boolean", default: "true", description: "Fill the polygons at 14%. Dashed series are never filled." },
        { name: "legend", type: "boolean", default: "two or more series", description: "Series buttons: a click hides or shows a series (never the last one), hover or focus fades the others." },
        { name: "height", type: "number", default: "320", description: "The drawing height in px; on a narrow card it shrinks to what the radius needs." },
        { name: "empty", type: "string", default: "\"No data\"", description: "The text of the dashed empty state." },
        { name: "Motion", type: "120 ms ease-out", description: "Emphasis fades the other series (opacity only). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Puts every series on one scale with round ring values, or a band you pin with min and max, so a small gap between models is not exaggerated by accident.",
    "Sizes the radius from the room left after the axis labels, which are measured with the page font, wrapped to two lines and anchored left, right or centred by their side; on a phone the drawing gets only as tall as it needs.",
    "Reads one axis across every series: hover near a spoke or use the arrow keys, the spoke and its dots grow and a tooltip off the tip lists each value.",
    "Hides a series from its legend button and fades the others while a legend button is hovered or focused; a dashed series is drawn as an unfilled target.",
    "Is one tab stop with Left, Right, Up, Down, Home and End, Escape hides the tooltip, a polite live region reads the axis, and a hidden table holds every value.",
  ],
  states: [
    { state: "Hover or arrow keys on an axis", moves: "The spoke darkens, its dots grow and fill, the label turns bold, the tooltip lists every series", timing: "instant" },
    { state: "Legend hover or focus", moves: "The other series fade to 25%", timing: "120ms, ease-out" },
    { state: "Legend click", moves: "The series hides; the button is struck through (aria-pressed false)", timing: "instant" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
  ],
  worksWith: [
    { slug: "model-leaderboard", title: "Model Leaderboard", note: "The ranked view of the same models." },
    { slug: "eval-suite", title: "Eval Suite", note: "The runs behind each score." },
    { slug: "dumbbell-chart", title: "Dumbbell Chart", note: "Two versions of one model per capability, with the change." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing is a focusable image named with its scale and each series' strongest axis. Arrow keys announce an axis with every series' value in a polite live region, and a visually hidden table holds all values, so nothing depends on reading the polygons.",
      ],
    },
  ],
  whenToUse: ["Two or three profiles over five to ten comparable measures on one scale, where the overall shape matters."],
  whenNotToUse: [
    "Exact comparisons or many series: use grouped bars in [Chart](/docs/chart) or [Dumbbell Chart](/docs/dumbbell-chart).",
    "Measures on different units: normalise them first, or use a table.",
  ],
};

export default meta;
