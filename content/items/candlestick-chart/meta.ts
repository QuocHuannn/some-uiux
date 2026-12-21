import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "candlestick-chart",
  title: "Candlestick Chart",
  description: "Open, high, low and close per period: a wick spans the range and a body runs from open to close, hollow when the price rose and solid when it fell, so direction reads without colour too. An optional volume strip sits underneath and a dashed moving average smooths the closes.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Wholesale or spot prices per hour or day",
    "Exchange rates and fund prices in a dashboard",
    "Any measure with a start, an end and an intra-period range, such as queue depth per hour",
  ],
  examples: [
    { title: "Candlestick Chart", controls: ["Period", "Average"], registry: ["candlestick-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["candlestick-chart"] },
  ],
  registry: ["candlestick-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, open, high, low, close, volume? }[]", default: "required", description: "One candle per period, oldest first. Candles missing a price are left out; a wick is widened to cover its body if the feed disagrees. Keys keep candles across updates, so a window that moves on slides." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "format / formatVolume", type: "(value) => string", default: "grouped numbers / compact numbers", description: "Prices on the axis and in the tooltip; volumes in the tooltip and table." },
        { name: "average", type: "number", default: "0", description: "Periods in a dashed simple moving average of the close, with a key under the chart and a row in the tooltip and table. It starts at the first period with a full window. 0 or 1 hides it." },
        { name: "volume", type: "boolean", default: "true", description: "A 40px volume strip under the candles when any candle has a volume." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The candle in focus, controlled or not; the others fade and a dashed guide marks it." },
        { name: "height", type: "number", default: "240", description: "Price area height in px, above the volume strip and the period names." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Shows every k-th period name so names never touch, whatever the count and width.",
    "Narrows bodies down to a 1px line for long windows, and drops their rounding when they get thin.",
    "Draws a flat period (open equals close) as a 1px body so it never disappears.",
    "Handles prices below zero; the axis covers the whole range with round ticks.",
    "Slides candles, volume bars and the average to their new places on a spring when the data changes.",
  ],
  states: [
    { state: "First view", moves: "Candles fade in left to right while volume bars rise; the average fades in last", timing: "18ms stagger up to 600ms, once" },
    { state: "New data", moves: "Candles, volume bars and the average line slide to their new values", timing: "spring, about 450ms" },
    { state: "Focus", moves: "A dashed guide marks the candle, the others fade to 40%, the tooltip glides beside it", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "brush-chart", title: "Brush chart", note: "Pick the window to show from a longer history." },
    { slug: "animated-number", title: "Animated number", note: "The latest close above the chart." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus picks the latest period; Left and Right step one period, Page Up and Page Down ten, Home and End jump to the ends, and Escape clears the focus. Each period is announced with its four prices, the change and the volume.",
        "A hidden table lists every period, and a summary gives the first open, the last close and the range.",
      ],
    },
    {
      title: "Colour",
      paragraphs: ["Rises use the chart's third colour and falls its fifth. A rise is also hollow and a fall solid, so the chart still reads in greyscale and for colour-blind readers."],
    },
  ],
  whenToUse: [
    "The range inside each period matters as much as where it ended.",
    "Readers who already know the form, such as traders and analysts.",
  ],
  whenNotToUse: [
    "Only the closing value matters: a line in Chart is easier to read.",
    "More than about 200 periods on screen: candles turn into lines; aggregate to longer periods first.",
  ],
};

export default meta;
