import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "timeline-scrubber",
  title: "Timeline Scrubber",
  description: "A time axis with ticks and one marker that anchors a card. Drag it or use the arrow keys; the card stays inside the track at both ends.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Scrubbing a night of incidents or deploys",
    "Picking a moment on a run's timeline to inspect",
    "A replay position for a recording",
    "Any axis where one chosen moment explains a card"
  ],
  examples: [
    {
      title: "Timeline Scrubber",
      controls: [],
      registry: [
        "timeline-scrubber"
      ],
    }
  ],
  registry: [
    "timeline-scrubber"
  ],
  props: [
    {
      rows: [
        {
          name: "label",
          type: "string",
          description: "Names the slider for assistive tech."
        },
        {
          name: "min / max",
          type: "number",
          description: "The ends of the axis, in your own unit."
        },
        {
          name: "step / bigStep",
          type: "number",
          default: "range/100, 10 steps",
          description: "Arrow keys and Page Up and Page Down move by these."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "number",
          default: "min",
          description: "Controlled or not."
        },
        {
          name: "tickEvery",
          type: "number",
          default: "range/6",
          description: "A tick and label every this many units; both ends always get one."
        },
        {
          name: "formatTick / formatValue",
          type: "(v) => ReactNode / string",
          default: "the number",
          description: "The label under a tick, and what a screen reader says."
        },
        {
          name: "card",
          type: "(v) => ReactNode",
          description: "A card above the marker. Not in the layout: leave room above the axis."
        },
        {
          name: "cardPad / stem",
          type: "number",
          default: "0 / 28",
          description: "Gap between card and track edges, and the stem length in px."
        },
        {
          name: "Motion",
          type: "-",
          description: "Marker, stem and card ride one transform (container-query units), 180ms ease-out, none while dragging, none under reduced motion. A fast release keeps going: it lands where the speed carries it (snapped to the step) over 180 to 420ms by speed."
        }
      ]
    }
  ],
  handles: [
    "Draws a line with ticks and labels in your own unit and shows one marker you drag along it.",
    "Anchors a card above the marker on a stem, and keeps the card inside the track at both ends.",
    "Moves with the arrow keys, Page Up and Page Down, Home and End, and reads the value out through aria-valuetext.",
    "Works controlled or not, and snaps to a step so values never carry floating point dust.",
    "Moves the marker with a transform only, and holds still without a transition under reduced motion."
  ],
  states: [
    {
      state: "Point or drag",
      moves: "The marker follows the pointer with no easing while it is held",
      timing: "none"
    },
    {
      state: "Key press or click",
      moves: "The marker and card ease to the new value",
      timing: "180ms, ease-out"
    },
    {
      state: "Focus",
      moves: "The marker shows a ring",
      timing: "colour only"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The marker jumps",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chart",
      title: "Chart",
      note: "A sparkline or trend inside the card for the chosen moment."
    },
    {
      slug: "heatmap",
      title: "Heatmap",
      note: "Pick a day on the grid, then scrub its hours."
    },
    {
      slug: "animated-number",
      title: "Animated numberA headline that follows the marker.",
      note: ""
    }
  ],
  notes: [],
  whenToUse: [
    "Choosing one moment on a night, a run or a recording, where a card should explain that moment.",
    "A replay position the keyboard can move as well as the pointer."
  ],
  whenNotToUse: [
    "A numeric range or volume: use [Slider](/docs/slider).",
    "A trend of a number over time: use [Chart](/docs/chart).",
    "Where activity piles up across two axes: use [Heatmap](/docs/heatmap)."
  ]
};

export default meta;
