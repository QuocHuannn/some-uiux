import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "connected-scatter",
  title: "Connected Scatter",
  description:
    "Two measures that move together over time, such as acquisition cost against lifetime value, on one plot: every month is a point joined to the next by a smooth path with small direction arrows. A dashed target ratio line splits the plot and shades the healthy side. The path draws itself in the first time it is seen, a head marks the selected month and rides the real curve as you scrub or press Play, and switching channel morphs every point to the new series while the readout counts through.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Unit economics: CAC against LTV, and whether it is heading toward the target ratio",
    "Comparing how channels or segments travelled through the same two measures",
    "Any pair that trades off over time: what you charge against how many buy, or ad budget against sign-ups",
  ],
  examples: [
    { title: "Connected Scatter", controls: [], registry: ["connected-scatter"] },
    { title: "Edge cases", controls: ["Data"], registry: ["connected-scatter"] },
  ],
  registry: ["connected-scatter"],
  props: [
    {
      rows: [
        { name: "series", type: "{ id, name, points, notes? }[]", default: "required", description: "Series to switch between. points are { label, x, y } in time order, the same number in every series so a switch morphs point by point. notes ({ index, text, side? }) label the months that explain a turn; the first and last month are labelled for you." },
        { name: "value / defaultValue / onValueChange", type: "string", default: "first series", description: "The series shown, controlled or not." },
        { name: "xAxis / yAxis", type: "{ name, title, min, max, step }", default: "required", description: "name goes into the readout and table, title along the axis; min and max zoom to where the data lives; step sets the gridlines." },
        { name: "targetRatio", type: "number", default: "3", description: "Slope of the dashed line y = ratio times x through the origin. The side above it is shaded healthy, and the readout says whether the month is above or below." },
        { name: "formatValue / formatTick", type: "(v) => string", default: "whole dollars", description: "Values in the readout, tooltip and table; tick labels (default formatValue)." },
        { name: "periodLabel", type: "string", default: "\"Month\"", description: "What one point is, in the readout, the scrubber's name, the Play button and the table: Week, Quarter." },
        { name: "title / description", type: "ReactNode", default: "\"CAC and LTV by channel\" / names the axes and dates", description: "Heading and the line under it." },
        { name: "onMonthChange", type: "(index) => void", description: "Reports the index once the head comes to rest, after a drag ends, an arrow key, a tap, a pause or the last month of playback; never mid-glide." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Traces the path as Catmull-Rom curves sampled 24 times a segment, so the head is a lookup that rides the curve rather than the straight line between months",
    "Pressing the scrubber sends the head gliding to the finger, dragging then tracks it exactly, and letting go eases it onto the closest month with no overshoot",
    "Moves the dots, the arrows and the curve together on one spring to the new series; switching again halfway turns from the drawn shape",
    "Draws in real pixels at every size; under 480px of plot the notes and line labels hide and every other x tick is dropped",
    "Shows the trail solid up to the head and the rest dotted, with arrows that darken as the head passes them",
  ],
  states: [
    { state: "First view", moves: "The head travels every month and the trail draws behind it; dots, arrows and labels fade in when it lands", timing: "about 2.4s, once" },
    { state: "Scrub", moves: "The head glides to the pointer, follows it, settles on a month", timing: "spring, about 450ms" },
    { state: "Play", moves: "The head moves along the curve; at the end the button replays", timing: "2.4 months a second" },
    { state: "Series switch", moves: "Points, arrows and path morph; numbers count through", timing: "spring, about 450ms" },
    { state: "Empty", moves: "A dashed note", timing: "instant" },
    { state: "Reduced motion", moves: "Finished path at once, the head jumps month to month, playback steps, no morph", timing: "0ms" },
  ],
  worksWith: [
    { slug: "line-replay", title: "Line Replay", note: "Replay one series over a day with key moments." },
    { slug: "slope-chart", title: "Slope Chart", note: "Many items at exactly two moments." },
    { slug: "chart", title: "Chart", note: "When time is the axis and one measure is enough." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The scrubber is a slider over the months: Left and Right move one month, Page Up and Page Down three, Home and End jump to the ends. Its spoken value names the month, the two figures, their ratio, and which side of the target line the point is on. The series switch is a radio group; Play is a button whose name says what it will do.",
        "The readout above the plot is plain text in a dl element, so the chosen month and its figures never live only in the drawing. A polite live region speaks when the head settles and when the series changes. The drawing is hidden from assistive tech; a hidden table lists every month of the current series with both values and the ratio.",
      ],
    },
  ],
  whenToUse: [
    "When the story is how two measures moved together over time and whether they head toward a target ratio.",
    "A few channels or segments that took different routes through the same months.",
  ],
  whenNotToUse: [
    "Time is the axis and one measure is enough: use Chart.",
    "Many items at exactly two moments: use Slope Chart.",
    "Points with no time order to connect: use a plain scatter.",
  ],
};

export default meta;
