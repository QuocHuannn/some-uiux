import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "metric-ticker",
  title: "Metric Ticker",
  description: "One row of live numbers above a dashboard. Each fresh reading turns over like a mechanical counter, and a signed delta lights up next to it in green or red depending on whether that metric moving that way is welcome. Point at a number, tab to it or tap it to see a small trend chart with its range. When there are more numbers than room, the row slides past as a band you can stop, drag and fling, or it becomes a scroller.",
  section: "Components",
  category: "Data display",
  usedFor: ["The live headline of an operations or product dashboard", "A status page strip of latency, errors and throughput", "Wall screens that people glance at", "A header strip that has to fit a phone and a wide monitor"],
  examples: [
    { title: "Metric Ticker", controls: ["Stream", "Live Paused", "Metrics", "4 8 1 None", "Overflow", "Marquee Scroll", "Labels", "Short Long"], registry: ["metric-ticker"] },
    { title: "Status page", controls: [], registry: ["metric-ticker", "button"] },
  ],
  registry: ["metric-ticker"],
  props: [
    {
      rows: [
        { name: "metrics", type: "TickerMetric[]", description: "{ id, label, value, format?, delta?, positive?, history?, caption? } in display order. Pass a new array when a value changes; changes are matched by id." },
        { name: "metrics[].format", type: "Intl.NumberFormatOptions", default: "whole numbers", description: "Currency, percent, or a unit such as { style: \"unit\", unit: \"millisecond\" }." },
        { name: "metrics[].delta", type: '"percent" | "absolute"', default: '"percent"', description: "percent shows the move as a share of the last reading; absolute shows the plain difference, formatted like the value. A rate formatted as a percent moves in points (0.3 pts)." },
        { name: "metrics[].positive", type: '"up" | "down"', default: '"up"', description: "The direction you want. Use down for things like response time, failures or spend, where a climb should light up red." },
        { name: "metrics[].history", type: "number[]", description: "Recent values, oldest first, for the sparkline. Without it the ticker keeps the last historyLength readings it saw." },
        { name: "metrics[].caption", type: "string", default: '"Last n updates"', description: "Context at the top of the trend panel." },
        { name: "overflow", type: '"marquee" | "scroll"', default: '"marquee"', description: "What happens when the metrics do not fit. Metrics that fit share the width." },
        { name: "speed", type: "number", default: "32", description: "Marquee drift in px per second." },
        { name: "flashDuration", type: "number", default: "1600", description: "How long, in ms, a fresh delta stays bright before fading to its calm tint." },
        { name: "historyLength", type: "number", default: "24", description: "How many past readings the ticker remembers per metric for its chart, used only without history." },
        { name: "locale", type: "string", default: '"en-US"', description: "Fixed so the server and the browser print the same digits." },
        { name: "label", type: "string", default: '"Live metrics"', description: "Accessible name of the strip." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. Leave room under the strip for the trend panel, or let it float over the content below." },
      ],
    },
  ],
  handles: [
    "Values roll on the kit odometer, only the digits that changed, in the direction the value moved, from the ones place outward",
    "Each change flashes once: a deeper tint that drains over flashDuration, the arrow sliding in from its direction and one ring, then a quiet resting tone",
    "Good and bad news come from positive, and always pair colour with an arrow and a signed amount",
    "Whether the strip fits is measured with a ResizeObserver, not a breakpoint, with hysteresis so it never flaps",
    "The marquee eases to a stop under the pointer, on focus and while a panel is open, can be dragged and flicked, and pulls a focused metric into view",
    "The loop is one transform on one frame loop and stops offscreen, in a hidden tab and whenever the metrics fit",
    "The trend panel grows out of its metric and glides to the next one; the sparkline draws in and the last point pops",
    "Readings are never announced as they tick; each metric reads its value and change when focused",
  ],
  states: [
    { state: "New reading", moves: "Digits roll, ones first", timing: "420ms, 40ms per place" },
    { state: "Change", moves: "Delta tint drains, arrow slides in, a ring expands and fades", timing: "flashDuration (1600ms); 280ms; 600ms" },
    { state: "Marquee pause", moves: "The drift eases to zero and picks up again", timing: "about 500ms" },
    { state: "Drag release", moves: "The flick decays back into the drift", timing: "about 500ms" },
    { state: "Panel", moves: "Grows from the metric; glides between metrics; content crossfades", timing: "glide spring; 180ms" },
    { state: "Sparkline", moves: "The line draws, the area fades up, the end dot pops", timing: "420ms; 280ms; 180ms after 380ms" },
    { state: "Reduced motion", moves: "No marquee (it scrolls), digits swap, no flash travel, the panel fades and the line appears drawn", timing: "0ms" },
  ],
  worksWith: [
    { slug: "number-ticker", title: "Number Ticker", note: "One rolling number in a sentence or a hero; Metric Ticker is a strip of labelled readings with deltas and trends." },
    { slug: "live-metrics", title: "Live Metrics", note: "Full cards with charts when the trend is the content." },
    { slug: "spark-chart", title: "Spark Chart", note: "A sparkline that stays on screen in a table row or a tile." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The strip is a labelled section holding a list of buttons with a roving tab index, so the whole strip costs one Tab. Arrow keys move between metrics and wrap; Home and End jump. Each button is named with its label, formatted value and change (Truck wait, 23 min, up 11 min) and controls the trend panel through aria-expanded and aria-controls. Enter or Space pins the panel, Escape closes it.",
        "The second copy that lets the band loop without a seam is aria-hidden and inert. Readings stay out of any live region, since a row refreshing every second would drown out the rest of the page; a metric speaks when focus reaches it. The chart is decoration only, and the panel spells out the direction, lowest and highest value as text.",
      ],
    },
    {
      title: "Metric Ticker or Number Ticker",
      paragraphs: ["Number Ticker is a text animation for one number. Metric Ticker is a dashboard component: several labelled metrics, each with its own format, change and direction of good news, a trend panel and an overflow strategy. They share the odometer."],
    },
  ],
  whenToUse: ["Four to eight metrics that change on their own and are glanced at while doing something else."],
  whenNotToUse: [
    "A couple of big figures that need explanation around them: use [Live Metrics](/docs/live-metrics) cards.",
    "The trend over time is the main content: use a [Chart](/docs/chart).",
    "Numbers updated daily or less: the moving treatment would oversell how fresh they are.",
  ],
};

export default meta;
