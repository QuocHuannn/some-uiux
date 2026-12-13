import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "live-activity-pills",
  title: "Live Activity Pills",
  description:
    "Seven tactile obsidian micro-telemetry pills paired with a three-column opposing marquee wall for agent uptime, throughput waves, live run countdowns, context splits, multi-region load, API quotas and cluster health.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Telemetry showcase walls on product and ops landing pages",
    "Compact status strips for live agent runs and token budgets",
    "Multi-region worker activity and API quota monitors",
    "Ambient hardware-style dark widgets in dashboards or side rails",
  ],
  examples: [
    { title: "Live Activity Pills", controls: ["Backdrop", "Ambient Dark Light", "Paused"], registry: ["live-activity-pills"] },
    { title: "Interactive pills", controls: [], registry: ["live-activity-pills"] },
  ],
  registry: ["live-activity-pills"],
  props: [
    {
      title: "LiveActivityWall",
      rows: [
        { name: "variant", type: "\"ambient\" | \"dark\" | \"light\"", default: "\"ambient\"", description: "Backdrop finish: luminous indigo-violet ambient glow, deep obsidian dark surface, or light studio backdrop." },
        { name: "paused", type: "boolean", default: "false", description: "Freezes all three vertical marquee columns in place." },
        { name: "pauseOnHover", type: "boolean", default: "true", description: "Pauses every column while a pointer hovers over the wall. Focus inside always pauses." },
        { name: "speed", type: "number", default: "34", description: "Base loop duration in seconds for column one. Center and right columns offset slightly for subtle parallax." },
        { name: "height", type: "number | string", default: "560", description: "Stage height of the scrolling marquee container in pixels or CSS length." },
        { name: "still", type: "boolean", default: "false", description: "Renders the balanced static grid instead of the scrolling wall. Activated automatically under prefers-reduced-motion." },
        { name: "columns", type: "ReactNode[][]", default: "every pill", description: "The pills of each column, up to three. Three columns from 840px wide, two from 560px, one below." },
      ],
    },
    {
      title: "Pills",
      rows: [
        { name: "DotMatrixBudgetPill", type: "year, week, day, percent, label, palette, values", default: "93.7% spectrum", description: "Interactive 38x6 pixel-dot LED matrix with clickable columns and live uptime or budget readout. palette: \"spectrum\" | \"budget\" | (column, columns) => colour." },
        { name: "ThroughputWavePill", type: "averageLatency, throughput, bars, p99, load, okRate, still", default: "45 ms avg", description: "22 golden-amber vertical capsule bars with gentle wave shimmer and per-bar hover inspection." },
        { name: "RunTimerPill", type: "initialSeconds, label, defaultRunning, onToggle", default: "1200 (00:20:00)", description: "Radial dotted halo, tabular digital clock, and real interactive Play/Pause countdown button." },
        { name: "ContextStripPill", type: "window, windowLabel, label, segments, ticks, onSelectSegment", default: "128k ctx", description: "Color-segmented horizontal context bar with playhead hairline and clickable segment breakdown." },
        { name: "RegionMatrixPill", type: "regions, nowIndex", default: "NYC / SGN / TYO", description: "Three regional live clock rows aligned to a 16-slot activity grid with a bright vertical now line. regions: { code, timeZone, load[] }." },
        { name: "QuotaTrackPill", type: "defaultValue, value, max, step, unit, onValueChange", default: "5,000 / 10,000", description: "Interactive cyan progress track with circular thumb, neon percentage badge and scale ticks." },
        { name: "HealthRingPill", type: "category, status, latencyMs, rpsLabel", default: "Nominal State · 50 ms", description: "Multi-dot radial cluster health sensor with status headline, latency readout and live RPS indicator." },
      ],
    },
  ],
  handles: [
    "Provides seven composable obsidian telemetry pills sharing one tactile hardware surface, tabular numerals and specular hairline rim.",
    "Pairs individual interactive pills (live countdown timer, clickable context segments, scrubbable quota slider, inspectable dot-matrix and region cells) with a three-column opposing vertical marquee wall.",
    "Pauses every marquee column on hover, focus-within or when paused is true, and hides duplicated loop copies from assistive tech and Tab.",
    "Switches automatically to a still balanced grid when prefers-reduced-motion is active, and collapses cleanly from three columns to two on tablet and one on mobile.",
  ],
  states: [
    { state: "Wall marquee", moves: "Outer columns scroll up while the center column scrolls down in an endless loop", timing: "32s to 38s, linear" },
    { state: "Hover, focus or paused", moves: "Every marquee column holds in place until released", timing: "instant" },
    { state: "Timer toggle", moves: "Starts and pauses the live one-second countdown while pulsing the radial halo", timing: "120ms, ease out" },
    { state: "Context segment click", moves: "Highlights the selected share and dims sibling segments", timing: "120ms, ease out" },
    { state: "Quota scrub", moves: "Slides the glowing bar fill and circular thumb in sync with the percentage badge", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "Marquee renders as a still three-column grid and ambient shimmers stop", timing: "0ms" },
  ],
  worksWith: [
    { slug: "activity-stack", title: "Activity Stack", note: "Interactive notification stack when runs arrive, expand and dismiss." },
    { slug: "live-activity", title: "Live Activity", note: "Minimal base capsule shell for custom status lines." },
    { slug: "notch-island", title: "Notch Island", note: "Top-edge floating bar that opens into approvals." },
  ],
  notes: [],
  whenToUse: [
    "A telemetry showcase wall or compact status grid of dark obsidian micro-widgets for agent runs, throughput waves, context windows, regional clocks, API quotas and cluster health.",
    "Standalone interactive hardware-style pills in side rails, dashboards or product hero sections.",
  ],
  whenNotToUse: [
    "Live incoming alerts that stack, expand and auto-dismiss: use [Activity Stack](/docs/activity-stack).",
    "A single minimal capsule for your own custom row: use [Live Activity](/docs/live-activity).",
    "Full run span timings and tool payloads: use [Trace Waterfall](/docs/trace-waterfall).",
  ],
};

export default meta;
