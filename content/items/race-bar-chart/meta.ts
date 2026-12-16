import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "race-bar-chart",
  title: "Race Bar Chart",
  description:
    "A ranking played through time. Values glide between periods so every bar grows and every number counts instead of jumping, rows overtake each other on their own springs, the period rolls in large type above a running total, and a timeline plays, pauses, steps and scrubs. Items that drop past the visible count sink under the last row, one item can be highlighted as yours, and the whole race reads by keyboard, live region and a hidden table.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Agent templates, models or integrations ranked by usage month by month",
    "A year-in-review moment where the overtakes are the story",
    "Regions, stores or teams by bookings per quarter, scrubbed to any period",
  ],
  examples: [
    { title: "Race Bar Chart", controls: ["Bars", "Speed"], registry: ["race-bar-chart"] },
    { title: "Controlled, by quarter", controls: [], registry: ["race-bar-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["race-bar-chart"] },
  ],
  registry: ["race-bar-chart"],
  props: [
    {
      rows: [
        { name: "items", type: "{ id, label, group? }[]", default: "required", description: "What is ranked. The id keeps a bar's identity, colour and spring from period to period." },
        { name: "frames", type: "{ period, values }[]", default: "required", description: "One frame per period, oldest first. values maps item ids to numbers; a missing id is 0." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the hidden table." },
        { name: "groups", type: "{ id, label }[]", description: "Colour families in order. The first four take the chart hues and a legend lists them; without groups every bar takes the accent." },
        { name: "formatValue / formatTick", type: "(value) => string", default: "compact numbers", description: "Values on bars, in the total, tooltip and table; labels on the value axis (defaults to formatValue)." },
        { name: "bars", type: "number", default: "8", description: "How many bars show at once. Items under the cut wait below and rise in when they climb." },
        { name: "frame / defaultFrame / onFrameChange", type: "number", default: "0", description: "The period by index. A new controlled frame glides the race there; onFrameChange fires as the period on screen changes." },
        { name: "playing / defaultPlaying / onPlayingChange", type: "boolean", default: "false", description: "Playback. Playing at the last period replays from the first." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Start the first time the chart is mostly on screen. Never with reduced motion." },
        { name: "frameDuration", type: "number", default: "1400", description: "Milliseconds per period while playing." },
        { name: "loop", type: "boolean", default: "false", description: "After the last period, sweep back to the first and keep going." },
        { name: "highlight", type: "string", description: "Item id drawn with a stronger name, value and bar, such as your own product." },
        { name: "totalLabel", type: "string", default: "\"Total\"", description: "The word before the running sum in the header." },
        { name: "empty", type: "ReactNode", default: "\"No data yet\"", description: "Shown in a dashed box when there are no items or frames." },
        { name: "className", type: "string", description: "On the root figure." },
      ],
    },
  ],
  handles: [
    "Runs time as one continuous clock: values are interpolated between periods, so bars grow and the figures count smoothly while playing, and a step or a scrub glides on a critically damped spring instead of cutting.",
    "Gives every row its own spring towards its rank, so an overtake reads as one slide; bars that climb into the shown set rise from under the cut and fade in, and bars that fall out sink away.",
    "Draws each bar as a translate inside a clipped track and writes positions, values, ticks, the total and the timeline straight to the DOM in one animation-frame loop; React renders only when the period, the tick set or the reading changes.",
    "Lets the value axis follow the leader, with ticks that slide as the scale grows and fade in or out when the round step changes.",
    "Rests the loop when nothing moves, when the chart is off screen and when the tab is hidden, and picks up where it was when it comes back.",
  ],
  states: [
    { state: "Playing", moves: "Bars grow, numbers count, rows overtake, period rolls in", timing: "frameDuration per period, linear" },
    { state: "Step / scrub", moves: "The race glides to the new period", timing: "critically damped spring, about 600ms" },
    { state: "Overtake", moves: "Rows slide past each other", timing: "spring, about 450ms" },
    { state: "Replay", moves: "Sweeps back through every period, then plays", timing: "spring, then linear" },
    { state: "Reading", moves: "Tooltip beside the bar end, follows it while playing", timing: "spring glide" },
    { state: "Empty", moves: "A dashed note", timing: "instant" },
    { state: "Reduced motion", moves: "No autoplay; periods step without interpolation and rows land in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "bar-list", title: "Bar List", note: "The same ranking for one period, as a quiet list." },
    { slug: "chart", title: "Chart", note: "The exact trend of a few of the racers over the same months." },
    { slug: "model-leaderboard", title: "Model Leaderboard", note: "A ranked table with the detail behind each row." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The bars are one tab stop. Space or Enter plays and pauses, Left and Right step a period, Home and End jump to the first and last, Up and Down read the bars by rank with a tooltip, and Escape clears the reading.",
        "The timeline is a slider whose value text is the period name; arrows step, Page Up and Page Down move three periods, and Space plays or pauses. Stepping says the period and who leads; reading a bar says its name, rank and value. Playback itself is quiet until it pauses or finishes.",
        "Names and values are printed on each row, so colour only adds the family. For screen readers, an off-screen table has one row per item and one column per period.",
      ],
    },
    {
      title: "Data",
      paragraphs: [
        "Cumulative totals (so far this year) give the classic race where leaders are overtaken but never shrink. Per-period values work too: bars then shrink as well as grow.",
      ],
    },
  ],
  whenToUse: [
    "The order of the leaders over many periods is the story, and the motion helps tell it.",
    "People should be able to stop on any period and read exact values.",
  ],
  whenNotToUse: [
    "The exact shape of each trend matters more than rank: use Chart.",
    "A single period's ranking: use Bar List.",
    "A dashboard that people glance at: autoplay pulls attention from everything else on the page.",
  ],
};

export default meta;
