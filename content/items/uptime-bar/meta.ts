import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "uptime-bar",
  title: "Uptime Bar",
  description: "One row of day bars for one service. Up, degraded, down or no data, a tooltip on hover or focus, one tab stop with the arrow keys to inspect days, and a spoken summary worked out from the data.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Model endpoint uptime",
    "Provider status",
    "Service health history",
    "Incident timelines"
  ],
  examples: [
    {
      title: "Uptime Bar",
      controls: [],
      registry: [
        "uptime-bar"
      ],
    },
    {
      title: "With incidents",
      controls: [],
      registry: [
        "uptime-bar"
      ],
    },
    {
      title: "Compact",
      controls: [],
      registry: [
        "uptime-bar"
      ],
    },
    {
      title: "Custom range",
      controls: [],
      registry: [
        "uptime-bar"
      ],
    }
  ],
  registry: [
    "uptime-bar"
  ],
  props: [
    {
      rows: [
        {
          name: "daysrequired",
          type: "UptimeDay[]",
          default: "required",
          description: "One entry per day, oldest first: { date, status: up | degraded | down | none, downtimeMinutes?, note? }. date is a YYYY-MM-DD string or a Date (read in UTC)."
        },
        {
          name: "label / sublabel",
          type: "string",
          description: "The service name and a muted line next to it. Without a label, pass aria-label."
        },
        {
          name: "uptime",
          type: "number | null",
          default: "computed",
          description: "Overrides the percent worked out from days. null shows No data."
        },
        {
          name: "showUptime",
          type: "boolean",
          default: "true",
          description: "The percent at the right of the label line."
        },
        {
          name: "startLabel / endLabel",
          type: "string",
          default: "n days ago / Today",
          description: "The two ends under the bars. endLabel=\"\" hides both."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "Bar height, 24 or 32 px."
        },
        {
          name: "onDaySelect",
          type: "(day, index) => void",
          description: "Enter, Space or a click on a day."
        },
        {
          name: "Uptime math",
          type: "uptimePercent(days)",
          description: "Days with no data are left out. downtimeMinutes count as downtime; a down day without minutes counts as a full day; a degraded day without minutes counts as none. 99.9999 is shown as 99.99%, never rounded up to 100%."
        },
        {
          name: "Keyboard",
          type: "listbox",
          description: "The row is one tab stop. Left and Right move the inspected day, Home and End jump to the first and last, Enter selects. The tooltip follows."
        },
        {
          name: "a11y",
          type: "label",
          description: "The row is named with a summary worked out from the data (uptime, incident count and the latest incidents with their minutes), and each day is announced as you move. Colour is never the only cue: the tooltip and the announcement say the status in words."
        },
        {
          name: "Narrow",
          type: "container query",
          description: "The bars share the width, the gap and the corners tighten under 448 px. There is no horizontal scroll."
        },
        {
          name: "Motion",
          type: "tooltip",
          description: "The tooltip and the dimming of other days fade in 120 ms. With reduced motion they change at once."
        }
      ]
    }
  ],
  handles: [
    "Draws one bar per entry of `days`, oldest first, coloured up, degraded, down or no data, for any number of days.",
    "Works out the uptime percent from the days and shows it beside the `label` and `sublabel`, unless you pass `uptime` or turn `showUptime` off.",
    "Shows a tooltip for the hovered or focused day, placed at the start, centre or end of the row so it never leaves the edge.",
    "Keeps the whole row as one tab stop with a listbox role, moves a cursor between days with the arrow keys and calls `onDaySelect` on Enter, Space or click.",
    "Names the row for screen readers with a summary of the days, and gives each bar an accessible label describing its status.",
    "Offers `quiet` to dim the up days so only trouble stands out, a `size` of sm or md, and `startLabel` and `endLabel` for the two ends of the row."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Hover or focus on a day",
      moves: "The tooltip fades in over that bar",
      timing: "120ms, ease out"
    },
    {
      state: "Pointer or focus leaves",
      moves: "The tooltip fades out where it was",
      timing: "120ms, ease out"
    },
    {
      state: "Cursor moves by keyboard",
      moves: "The tooltip follows the selected day",
      timing: "none"
    },
    {
      state: "Data change",
      moves: "The bars are replaced at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "status-dot",
      title: "Status dot",
      note: "Pairs with it: a dot beside the service name shows the current state."
    },
    {
      slug: "chart",
      title: "Chart",
      note: "Pairs with it: the chart shows latency over time under the same service row."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Pairs with it: UptimeBar draws its own day tooltip, so use Tooltip for the label around it."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing, day by day, whether one service was up, degraded or down over the last weeks or months.",
    "A status page row where people want to inspect a bad day with the keyboard or a hover."
  ],
  whenNotToUse: [
    "A trend of a number over time: use [Chart](/docs/chart).",
    "Share of a limit used: use [Progress](/docs/progress).",
    "A single live state: use [Status Dot](/docs/status-dot)."
  ]
};

export default meta;
