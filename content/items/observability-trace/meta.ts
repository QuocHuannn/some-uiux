import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "observability-trace",
  title: "Observability Trace",
  description:
    "A lesson in reading a distributed trace. A waterfall lists every span in call order, indented under its caller, on one time axis; a playhead sweeps it while each bar grows in the accent colour as its call runs and settles to grey when it ends, and the header counts the time. Under it a service map, laid out left to right by call depth, sends a dot along each edge as one service calls the next. The steps then point things out: whichever span has the largest self time (time not spent waiting on its children) keeps the accent and a bold duration, a failed call ends with a red badge instead of its time, and the last step lights the critical path, the chain of spans that ran one after another and set the total, while the rest fade.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Observability and APM product pages", "Docs on tracing and spans", "Performance write-ups", "Teaching the critical path"],
  examples: [
    { title: "Observability Trace", controls: ["Service map", "Show the service map"], registry: ["observability-trace", "switch"] },
    { title: "Nightly export", controls: [], registry: ["observability-trace"] },
    { title: "Edge cases", controls: ["Case", "Held Long names No controls or map, 2×"], registry: ["observability-trace", "segmented-control"] },
  ],
  registry: ["observability-trace"],
  props: [
    {
      rows: [
        { name: "spans", type: "{ id, parent?, service, name, start, duration, error?: boolean | string }[]", default: "a 9-span feed request", description: "One trace, times in ms. The span without a parent is the root; spans whose parent is missing hang off it. error marks a failed call, a string becomes its badge (\"timeout\", \"503\")." },
        { name: "services", type: "Record<string, string>", default: "names for the sample", description: "Display names per service id, for the rows, the map and the captions. Unnamed services show their id." },
        { name: "slow", type: "string", description: "Span id to point out as slow. Default: the span with the most time not covered by its children." },
        { name: "title", type: "string", default: "the root span's name", description: "Heading; also names the group." },
        { name: "hideMap", type: "boolean", default: "false", description: "Drops the service map under the waterfall." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier. The sweep runs at about one sixth of real time with a minimum per step; 0 holds the frame." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the story, easing to a stop; setting it back to false plays again. The reader can still press Play. On from the start, the card opens on the critical path." },
        { name: "autoPlay / loop", type: "boolean", default: "true / true", description: "Starts once half the card is on screen, unless the reader already used a control, and starts over after the critical path." },
        { name: "controls", type: "boolean", default: "true", description: "Shows the step scrubber and the caption under it. Traces without a failed span have five steps instead of six." },
        { name: "label", type: "string", description: "Your own text alternative. Left out, it is written from the spans: count, services, total, the slow span, the failure and the critical path." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-trace-accent colours the playhead, running and slow spans, packets and the critical path (default --chart-1)." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of spans or services is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Orders spans as a tree, works out each span's own time and the critical path, and builds the steps from the trace itself, so your own spans get fitting captions",
    "Grows each bar exactly with the playhead, so short calls are short and the slow one visibly takes its time",
    "Reserves every row from the start and fades rows in as their call begins, so the waterfall never shifts",
    "Never relies on colour alone: a failure replaces its duration with a badge and the slow span's time turns bold",
    "Sleeps while scrolled away or in a background tab, eases to a stop on pause, and under reduced motion shows settled frames only, one step at a time when played",
  ],
  states: [
    { state: "Sweep", moves: "The playhead moves across the axis; running bars grow in the accent colour", timing: "about 6× slower than the trace" },
    { state: "Call", moves: "A dot travels the map edge from the calling service to the called one", timing: "420ms" },
    { state: "Span ends", moves: "Its bar settles to grey, or red with a badge if it failed", timing: "var(--su-dur)" },
    { state: "Error step", moves: "Every other row greys out: muted name, faint bar", timing: "var(--su-dur)" },
    { state: "Critical path", moves: "The playhead hides, path spans turn accent and the others grey out", timing: "var(--su-dur)" },
    { state: "Reduced motion", moves: "Opens on the critical path; Play and the steps swap settled frames without travel", timing: "2.4s per step when playing" },
  ],
  worksWith: [
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "The working component for real traces, with filters, search and zoom." },
    { slug: "multi-region-failover", title: "Multi-Region Failover", note: "Another infrastructure explainer with the same scrubber." },
    { slug: "payment-flow", title: "Payment Flow", note: "A step-by-step story of one request between companies." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The diagram is one image with a written summary: how many spans and services, the total, the slow span with its own time, the failure and the spans on the critical path. Bars, counters and the map change as it plays, so they belong to that image.",
        "The steps under the drawing are buttons sharing one tab stop (the arrow keys, Home and End jump along them), each named \"Step 5 of 6\" with its title and marked aria-current while it plays. Jumping to a step reads out its caption; automatic playback says nothing.",
      ],
    },
    {
      title: "Explainer or tool",
      paragraphs: [
        "This is a teaching figure for a page. To inspect real traces, with filters, search, zoom and inline errors, use Trace Waterfall.",
      ],
    },
  ],
  whenToUse: [
    "Pages that teach what a trace, a span and the critical path are.",
    "Product or docs pages for tracing and performance tools.",
  ],
  whenNotToUse: [
    "Inspecting real runs: use [Trace Waterfall](/docs/trace-waterfall).",
    "One request crossing several companies: use [Payment Flow](/docs/payment-flow).",
  ],
};

export default meta;
