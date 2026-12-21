import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "monitor-field",
  title: "Monitor Field",
  description:
    "A live value as a settings row: the name, the latest reading, and the last few seconds drawn as a line behind them. It reads a getter on the animation frame and writes straight to the page, so a fast signal never re-renders the panel around it. It rests off screen and in hidden tabs, slows to one reading a second under reduced motion, and can be paused.",
  section: "Components",
  category: "Forms",
  usedFor: ["Throughput, queue depth or load beside the settings that change them", "Frame time in a tweak panel", "A level or a rate in a live tool", "Any read-only number that moves"],
  examples: [{ title: "Monitor Field", controls: ["Size", "sm md", "Interval", "50 ms 100 ms 400 ms"], registry: ["monitor-field"] }],
  registry: ["monitor-field"],
  props: [
    {
      rows: [
        { name: "read", type: "() => number", description: "Called once per interval on the animation frame, never during render. Non-numbers are skipped." },
        { name: "value", type: "number", description: "Or pass the value as a prop; the latest one is sampled once per interval, so the reading moves at the interval and holds while paused." },
        { name: "label", type: "ReactNode", description: "The name at the start of the row; it names the group." },
        { name: "format", type: "(value: number) => string", default: "two decimals", description: "The reading as text." },
        { name: "min / max", type: "number", default: "follows the readings", description: "Fix the bottom and top of the plot; leave either out to fit the readings with a margin." },
        { name: "samples", type: "number", default: "64", description: "Readings drawn, oldest on the left." },
        { name: "interval", type: "number", default: "100", description: "Milliseconds between readings; at least 1000 under reduced motion." },
        { name: "paused / defaultPaused / onPausedChange", type: "boolean / (paused) => void", description: "Pause state, controlled or not. A paused row keeps its plot, dimmed." },
        { name: "pausable", type: "boolean", default: "true", description: "Shows the pause toggle." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "32 or 40px row." },
      ],
    },
  ],
  handles: [
    "Reads on requestAnimationFrame at the interval and shifts the line by one reading; the line, the area and the text are written to the DOM directly, with no React state per reading.",
    "Stops reading when the row leaves the screen (IntersectionObserver) and while the tab is hidden, and starts again where it left off.",
    "Fits the plot to the readings with a margin unless min and max are given; a flat signal still draws a line in the middle.",
    "Under reduced motion it reads at most once a second, so the line steps rather than streams.",
    "The pause toggle is a pressed button named after the row; the reading text is plain text, not a live region, so screen readers hear it when they reach it, not every 100ms.",
  ],
  states: [
    { state: "First render", moves: "A dash until the first reading after mount (static-export safe)", timing: "none" },
    { state: "Live", moves: "The line shifts left by one reading per interval and the number updates", timing: "interval, no easing" },
    { state: "Paused", moves: "Reading stops; the line dims to 50% and the toggle shows play", timing: "120ms opacity" },
    { state: "Off screen or hidden tab", moves: "Nothing is read or drawn", timing: "none" },
    { state: "Reduced motion", moves: "One reading a second at most", timing: "≥ 1000ms" },
  ],
  worksWith: [
    { slug: "control-panel", title: "Control Panel", note: "Draws a monitor row for every monitor entry." },
    { slug: "realtime-stream", title: "Realtime Stream", note: "A full chart for a live signal, with axes and markers." },
    { slug: "live-metrics", title: "Live Metrics", note: "Cards of live product numbers with rolling values and lines." },
  ],
  notes: [],
  whenToUse: [
    "Next to the settings that change a signal, so the effect of a tweak shows at once.",
    "A small, read-only live number in a dense panel.",
  ],
  whenNotToUse: [
    "A signal people analyse: [Realtime Stream](/docs/realtime-stream) has axes, markers and a pause to read.",
    "A value that changes rarely: show it as text.",
  ],
};

export default meta;
