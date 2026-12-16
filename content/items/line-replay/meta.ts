import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "line-replay",
  title: "Line Replay",
  description:
    "A line chart you watch like a recording. Press Play and the day unrolls left to right behind a playhead, the current value rides the tip and a clock moves along the time axis. Each key moment is marked as the playhead passes it: a marker settles on the line, a callout rises above the plot, and its row in the list lights up and, once that stretch has played, shows what followed. Around it sit a scrubber with a tick for each moment, a speed switch, and a readout that keeps the time, the current value, how it compares with a reference line and the highest value so far.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Launch or campaign days: watch traffic answer each announcement",
    "Incident reviews that step through a metric with the deploy, the alert and the rollback marked",
    "Reports and story pages where one series reads best in order",
  ],
  examples: [
    { title: "Line Replay", controls: [], registry: ["line-replay"] },
    { title: "Incident review, no comparison", controls: [], registry: ["line-replay"] },
    { title: "Edge cases", controls: ["Data"], registry: ["line-replay"] },
  ],
  registry: ["line-replay"],
  props: [
    {
      rows: [
        { name: "data", type: "{ time, value, baseline? }[]", default: "required", description: "Points oldest first, with time counted in minutes from the clock's zero. Gaps between points may differ. Give every point a baseline to draw the dashed comparison and the ratio; leave it out of all of them to hide both." },
        { name: "moments", type: "{ id, time, title, detail?, kind }[]", default: "[]", description: "Key moments on the same clock; a moment between points sits on the interpolated line. kind (launch, press, email, incident, milestone) picks the glyph. Incidents use the warning colour and report the deepest dip within 20 minutes; the rest report the change over the next hour." },
        { name: "title / description", type: "ReactNode", default: "\"Launch day\"", description: "Heading and the line under it." },
        { name: "seriesLabel / baselineLabel / valueLabel", type: "string", default: "\"Today\" / \"Typical day\" / \"Visitors\"", description: "Names in the legend, the ratio readout and the slider's value text." },
        { name: "formatTime / formatTick / formatValue", type: "(n) => string", default: "9:40 am / 6 am / 1,234", description: "The clock in the readout, the playhead, callouts and the list; the axis labels; values everywhere. Axis labels pick a round step that keeps about eight on the axis (four on narrow plots)." },
        { name: "duration", type: "number", default: "16", description: "Seconds a full replay takes at 1x." },
        { name: "defaultSpeed", type: "0.5 | 1 | 2 | 4", default: "1", description: "The starting speed." },
        { name: "defaultPosition", type: "\"start\" | \"end\"", default: "\"end\"", description: "The opening position. \"end\" draws the full series with all moments reached, and the button rewinds before playing." },
        { name: "autoPlay", type: "boolean", default: "false", description: "Starts a replay once, when at least 40% of the chart scrolls into view; never for readers who asked for reduced motion." },
        { name: "onMomentReached", type: "(moment) => void", description: "Fires when the replay runs past a moment while playing; dragging and jumping never fire it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Updates the drawing, labels, scrubber and readout by writing to the page directly on each frame; React only re-renders at a moment, at play or pause, and on resize",
    "Glides the playhead on a critically damped spring for jumps and for the rewind before a replay, so the line retracts or extends and a new jump mid-way turns from where it is",
    "Hides any hour label the moving clock would touch, and brings it back once the clock has passed",
    "Keeps the value axis fixed to the whole series, so nothing rescales while it plays",
    "Pauses when the chart scrolls out of view",
    "Moves the moments beside the chart from a 1000px container, under it in two columns below that, one column on phones",
  ],
  states: [
    { state: "Playing", moves: "The line draws, the tip label and clock follow, the readout counts", timing: "duration / speed" },
    { state: "Moment passed", moves: "Marker settles on the line, stem fades in, callout rises; the previous one fades out faster", timing: "glide for the callout, 180ms marker, 120ms exit" },
    { state: "Jump or replay", moves: "The playhead glides to the moment or to the start", timing: "spring, about 450ms" },
    { state: "Effect window played", moves: "The row reveals what followed", timing: "180ms fade" },
    { state: "Empty", moves: "A dashed note", timing: "instant" },
    { state: "Reduced motion", moves: "Playback still runs; glides, markers and callouts are instant; no autoplay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "Several series or ranges compared at a glance, without playback." },
    { slug: "connected-scatter", title: "Connected Scatter", note: "Replay how two measures moved together." },
    { slug: "timeline-scrubber", title: "Timeline Scrubber", note: "Scrub a timeline of events without a chart." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The scrubber is a slider measured in minutes. Space, Enter or K plays and pauses (at the end it replays); Left and Right step one point, Shift with them or Page Up and Page Down step an hour, Home and End jump to the ends. While paused its spoken value gives the clock time and the reading; during playback it stays quiet so a screen reader is not flooded.",
        "The readout repeats the time, the value, the ratio and the peak as text; the drawing is hidden from assistive tech. Passing a moment, pausing, jumping and finishing are announced once each. Moments form a numbered list of buttons; the most recent one passed carries aria-current, and what followed it is only exposed once that part of the day has played.",
      ],
    },
  ],
  whenToUse: [
    "When the order things happened in is the story: a launch, an incident, a match, a trading session.",
    "One series over one session or day, with a handful of moments that explain its turns.",
  ],
  whenNotToUse: [
    "Comparing several series or ranges at a glance: use Chart.",
    "Two measures moving together over time: use Connected Scatter.",
    "A list of events without a measure: use Timeline Scrubber.",
  ],
};

export default meta;
