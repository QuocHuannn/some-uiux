import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ridgeline",
  title: "Ridgeline",
  description: "Overlapping distributions, one smoothed ridge per group on a shared axis, so many shapes compare at once. Point at a ridge to lift it over its neighbours and read its median, middle half and range; scrub along the values for the share at or below; switch datasets and every curve morphs.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Response time by region",
    "Daily highs by month",
    "Run duration by agent",
    "Any set of distributions where the shape matters more than one average",
  ],
  examples: [
    { title: "Ridgeline", controls: ["Period"], registry: ["ridgeline"] },
    { title: "Below freezing", controls: [], registry: ["ridgeline"] },
    { title: "Edge cases", controls: ["Data"], registry: ["ridgeline"] },
  ],
  registry: ["ridgeline"],
  props: [
    {
      rows: [
        { name: "series", type: "{ id, label, values: number[] }[]", default: "required", description: "One ridge per series, top to bottom. Each ridge is a Gaussian kernel density of its raw values on a shared axis. Ids keep ridges across datasets so they morph. A series with no values stays flat and reads as no values." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "unit / format", type: "string / (value) => string", default: "\"\" / grouped numbers + unit", description: "Values on the axis, in the tooltip and the table. The default keeps a true minus sign for negatives." },
        { name: "domain", type: "[number, number]", default: "the data, padded, on round steps", description: "Fix the axis to compare several charts." },
        { name: "overlap / rowHeight", type: "number / number", default: "2.4 / 30", description: "How many rows the tallest peak rises into the rows above, and the row height in px." },
        { name: "bandwidth", type: "number", default: "Silverman's rule", description: "Kernel width in value units; larger is smoother." },
        { name: "tint", type: "boolean", default: "true", description: "Shade each ridge by its median, from a light tint of the accent (the lowest median) to full strength (the highest), with that scale under the axis. Off: every ridge in the accent." },
        { name: "active / defaultActive / onActiveChange", type: "string | null", description: "The lifted ridge, controlled or not. Lifting from outside raises the ridge; the tooltip shows while someone reads the chart." },
        { name: "empty", type: "ReactNode", default: "\"No data yet\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Scales every ridge to the tallest peak of all, so heights compare across rows, and draws ridges opaque so each hides the valleys behind it.",
    "Lifts the ridge in focus as a copy above the rest, with its middle half shaded and its median drawn.",
    "Morphs densities, quartiles and the axis domain together from what is drawn, so a dataset switch mid-morph turns smoothly.",
    "Rolls the ridges in from flat on first view, top row first.",
    "Picks the front-most ridge under the pointer, else the row it is in.",
  ],
  states: [
    { state: "First view", moves: "Ridges rise from flat in a quick wave from the top row", timing: "spring, about 700ms, once" },
    { state: "New data", moves: "Curves, medians and the axis morph to the new data", timing: "spring, about 450ms" },
    { state: "Lift", moves: "The ridge rises 6px over its neighbours; the others dim to 38%", timing: "glide spring 410ms; fade 180ms" },
    { state: "Scrub", moves: "A crosshair follows the value; the tooltip glides with it", timing: "spring follow" },
    { state: "Tap (touch)", moves: "Tap to read: the tapped ridge stays lifted with its tooltip until another tap moves it or a tap outside the chart blurs it", timing: "same as lift" },
    { state: "Reduced motion", moves: "Shapes land at once; the lift has no travel", timing: "0ms" },
  ],
  worksWith: [
    { slug: "heatmap", title: "Heatmap", note: "Counts on two axes when a distribution per cell is too much." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch the period; every curve morphs." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The chart is one tab stop. Up and Down choose a ridge (Home and End the first and last), Left and Right move the reading along the axis one step at a time, and Escape clears it.",
        "Each ridge is announced with its median, middle half, range and count, plus the share at or below the reading. A hidden table lists those statistics for every series.",
      ],
    },
  ],
  whenToUse: [
    "Comparing the shape of many distributions at once: where the bulk sits, how wide it is, whether there is a second peak.",
    "Showing how a change moved a whole distribution, not just its average.",
  ],
  whenNotToUse: [
    "A handful of values per group: show the points or a table.",
    "Exact comparisons of one statistic: use Chart's bars of the medians.",
  ],
};

export default meta;
