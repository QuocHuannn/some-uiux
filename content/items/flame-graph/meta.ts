import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "flame-graph",
  title: "Flame Graph",
  description: "A sampled call tree as stacked frames whose width is their total time: root on top (icicle) or at the bottom (flame), coloured by module, click or Enter to zoom into a frame with a breadcrumb back, search that highlights matching frames and their share, arrow keys between callers, callees and siblings, a tooltip with total and self time, and a self-time legend.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Where an agent worker spends its CPU: prompt rendering, parsing, tokenising",
    "Wall time of one slow run split by step and tool",
    "Tokens or cost by call path, with search for one tool",
    "Any tree of nested durations or amounts",
  ],
  examples: [{ title: "Flame Graph", controls: ["Orientation", "Data"], registry: ["flame-graph"] }],
  registry: ["flame-graph"],
  props: [
    {
      rows: [
        { name: "root", type: "FlameNode", default: "required", description: "{ name, module?, self?, children? }. A frame's total is its self plus its children's totals; frames with no time are left out." },
        { name: "label", type: "string", default: "required", description: "Names the graph for assistive tech and captions the table of frames." },
        { name: "orientation", type: "\"icicle\" | \"flame\"", default: "\"icicle\"", description: "icicle puts the root on top (most profilers); flame grows upward from it." },
        { name: "format / ruler", type: "(n) => string", default: "\"1,234 samples\" / compact", description: "A total or self value as text, and a ruler tick." },
        { name: "colors", type: "Record<string, string>", description: "A colour per module; the others take the chart palette, the most visible modules first." },
        { name: "toolbar", type: "boolean", default: "true", description: "The breadcrumb of the zoom path, the search field and Reset zoom." },
        { name: "legend", type: "boolean", default: "true", description: "Self time by module; hovering a module fades the frames of the others." },
        { name: "rowHeight", type: "number", default: "22", description: "The height of a row of frames in px." },
        { name: "defaultQuery", type: "string", default: "\"\"", description: "Search text to start with." },
        { name: "empty", type: "string", default: "\"No samples\"", description: "The text of the dashed empty state." },
        { name: "Motion", type: "360 ms ease-out", description: "Zooming eases the visible range to the frame (requestAnimationFrame). Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Lays frames left to right with children sorted widest first, colours them by module (lightened so labels keep body-text contrast in both themes) and writes the name inside any frame wide enough, cut with an ellipsis.",
    "Zooms into a frame on click or Enter: the range eases to it, its callers stay as full-width context rows, the breadcrumb shows the path (long paths collapse in the middle) and Escape or Reset zoom goes back.",
    "Searches names and modules as you type: matching frames keep their colour and an outline, the rest go grey, and a status line counts the matches and the share of time under them without counting nested matches twice.",
    "Shows total and self time, the share of the profile and of the caller in a tooltip; the legend lists self time by module and lights a module's frames on hover.",
    "Is one tab stop: Left and Right move between siblings, Up and Down between caller and callee (following the orientation), Home goes to the zoomed frame; a live region reads each frame and a hidden table lists up to 500 frames.",
  ],
  states: [
    { state: "Hover or arrow keys on a frame", moves: "An outline and the tooltip with total, self and shares", timing: "instant" },
    { state: "Zoom", moves: "The visible range eases to the frame; callers become full-width context", timing: "360ms, ease-out" },
    { state: "Search", moves: "Matches keep colour and gain an outline, the rest turn grey, the status counts them", timing: "instant" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "The zoom jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "The same spans in time order, for one request." },
    { slug: "run-trace", title: "Run Trace", note: "The steps of one agent run." },
    { slug: "latency-cdf", title: "Latency CDF", note: "Which requests are slow, before asking why." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The graph is one focusable image. Arrow keys announce each frame as \"html.extract_text, parse. Total 3.12 s, 9.7% of the profile, 94% of tools.web_search. Self 3.12 s. Depth 4.\" in a polite live region, and a visually hidden table lists the frames. The breadcrumb, search and Reset are ordinary controls; the search result count is a status message.",
      ],
    },
  ],
  whenToUse: ["A tree of nested durations, samples or amounts where you need to find the widest paths and zoom into one."],
  whenNotToUse: [
    "When order in time matters: use [Trace Waterfall](/docs/trace-waterfall).",
    "A flat list of costs: use [Bar List](/docs/bar-list).",
  ],
};

export default meta;
