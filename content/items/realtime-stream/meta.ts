import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "realtime-stream",
  title: "Realtime Stream",
  description:
    "One live measure as a line that scrolls continuously on a canvas. It trails the newest reading by one interval so each point slides in instead of popping, the value axis eases to what is visible, flagged readings pop a marker with a tag, and scrolling freezes on hover, touch or keyboard focus for reading a point while later readings wait behind it, then glides back to live. A rolling current value, a live or paused toggle and announced anomalies complete it.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Throughput, latency or queue depth of an inference pool or worker fleet",
    "A status page or operations panel that should look alive",
    "Watching one measure while a deploy or an experiment rolls out",
  ],
  examples: [
    { title: "Realtime Stream", controls: ["Window"], registry: ["realtime-stream"] },
    { title: "Controlled pause, fixed scale", controls: [], registry: ["realtime-stream"] },
    { title: "Edge cases", controls: ["Data"], registry: ["realtime-stream"] },
  ],
  registry: ["realtime-stream"],
  props: [
    {
      rows: [
        { name: "points", type: "{ t, value, anomaly? }[]", default: "required", description: "The feed in ascending time (ms). anomaly true draws a marker; a string also tags it. Append and trim to a few windows." },
        { name: "label", type: "string", default: "required", description: "The measure's name, used for the chart's accessible name, the big number and the table caption." },
        { name: "unit", type: "string", default: "\"\"", description: "After values: \"tok/s\", \"ms\"." },
        { name: "windowMs / interval", type: "number", default: "30000 / 1000", description: "The visible span, and the feed's usual gap; the head trails the newest reading by one interval." },
        { name: "height", type: "number", default: "200", description: "Plot height in px." },
        { name: "formatValue / formatTime", type: "(n) => string", default: "one decimal / HH:MM:SS", description: "Values in the readout, axis, tooltip and table; times in the tooltip and table. The default time uses the browser's zone, so pass a fixed-zone formatter if points are rendered on the server." },
        { name: "paused / defaultPaused / onPausedChange", type: "boolean", default: "false", description: "Pause from the Live button, Space, or the page. Readings keep arriving behind the held view." },
        { name: "pauseOnHover", type: "boolean", default: "true", description: "Hold the view while the pointer reads the plot." },
        { name: "min / max", type: "number", description: "Fix either end of the value axis; otherwise it follows the data (from zero for positive data near it)." },
        { name: "empty", type: "ReactNode", default: "\"Waiting for data\"", description: "Shown in the plot before the first reading." },
        { name: "className", type: "string", description: "On the root figure." },
      ],
    },
  ],
  handles: [
    "Maps data time to the frame clock: when a reading arrives the head starts from the reading before it and advances in real time, so the line moves continuously at the display rate, and stops at the newest reading if the feed stalls.",
    "Draws only the points inside the window (found by binary search) on one canvas at the device pixel ratio, in colours read from the theme a few times a second, so a theme switch repaints.",
    "Lets the y range catch up with the visible data over a few frames, so gridlines drift rather than snap; a flagged reading's marker scales in with a single bounce once the moving edge gets to it.",
    "Holds the view for reading and decays the offset back to live on release, so it glides rather than snaps.",
    "Puts a dip's tag under its marker and a peak's above it, and leaves out a tag that would cover a newer one (the marker stays and the tooltip names it).",
    "Stops its loop off screen, in hidden tabs, and whenever nothing moves.",
  ],
  states: [
    { state: "Live", moves: "The line scrolls; new points slide in at the right", timing: "continuous, display rate" },
    { state: "New range", moves: "Gridlines and labels ease to the visible values", timing: "about 220ms, exponential" },
    { state: "Anomaly", moves: "Marker and tag pop in with one overshoot", timing: "320ms" },
    { state: "Hold (hover, touch, keys, pause)", moves: "The view freezes; a hairline and dot read the point", timing: "instant" },
    { state: "Release", moves: "The view glides back to live", timing: "about 400ms" },
    { state: "Waiting", moves: "A note in the empty plot", timing: "instant" },
    { state: "Reduced motion", moves: "No scrolling, easing or pops; redraws when a reading arrives", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "History of the same measure, or several series." },
    { slug: "brush-chart", title: "Brush Chart", note: "Long histories people zoom into." },
    { slug: "live-metrics", title: "Live Metrics", note: "A set of live cards around one stream." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. On focus the scrolling stops and the latest point on screen is read out; Left and Right step a point, Page Up and Page Down ten, Home and End the oldest and newest visible, Space or Enter pauses and resumes, and Escape clears the reading and goes back to live, also out of a pause. On touch, press and drag across the plot to read points; lifting the finger goes back to live.",
        "The current value is text with the measure's name; its rolling digits are hidden from screen readers. The Live button says what it will do next, and shows a dot or pause bars as well as a word, so its state never depends on colour. Each flagged reading is spoken one time when it comes in, and an off-screen table keeps the twenty most recent readings and their tags.",
      ],
    },
    {
      title: "Feeding it",
      paragraphs: ["Match interval to how often your source sends, size windowMs to hold some dozens of readings, and keep a couple of windows in the array. Unusual readings are marked by you, on the data, with a short label; nothing is detected automatically."],
    },
  ],
  whenToUse: ["A single number that changes live, sampled from several times a second to every few seconds, mostly interesting for its recent past."],
  whenNotToUse: [
    "A static or historical series: use [Chart](/docs/chart).",
    "Long histories to zoom into: use [Brush Chart](/docs/brush-chart).",
    "A tiny trend next to a number: use [Spark Chart](/docs/spark-chart).",
  ],
};

export default meta;
