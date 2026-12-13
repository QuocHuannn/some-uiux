import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "time-range-card",
  title: "Time Range Card",
  description: "A start and an end on one day. Duration chips set the end from the start, moving the start keeps the length, and the note under them says the length in words. An end at or before the start is flagged on the field and Apply waits.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Focus time and office hours",
    "Maintenance windows",
    "Start and end time filters"
  ],
  examples: [
    {
      title: "Time Range Card",
      controls: [
        "Reset"
      ],
      registry: [
        "time-range-card"
      ],
    },
    {
      title: "End before start",
      controls: [],
      registry: [
        "time-range-card"
      ],
    }
  ],
  registry: [
    "time-range-card"
  ],
  props: [
    {
      rows: [
        {
          name: "value / defaultValue",
          type: "{ start, end }",
          default: "9:00 to 10:00",
          description: "Minutes after midnight."
        },
        {
          name: "onValueChange",
          type: "(range) => void",
          description: "Any change, valid or not."
        },
        {
          name: "title / description",
          type: "ReactNode",
          default: "\"Time range\"",
          description: "The heading and the line under it."
        },
        {
          name: "step",
          type: "number",
          default: "30",
          description: "Minutes between the times in the selects."
        },
        {
          name: "min / max",
          type: "number",
          default: "0 / 1440",
          description: "The earliest and latest times offered."
        },
        {
          name: "durations",
          type: "number[]",
          default: "[30, 60, 90, 120, 180]",
          description: "Chips that set the end from the start. [] hides them."
        },
        {
          name: "hourCycle",
          type: "\"12\" | \"24\"",
          default: "\"12\"",
          description: "The clock."
        },
        {
          name: "onApply",
          type: "(range) => void",
          description: "Shows Apply. It waits while the range is invalid."
        },
        {
          name: "onCancel",
          type: "() => void",
          description: "Shows Cancel."
        },
        {
          name: "applyLabel",
          type: "string",
          default: "\"Apply\"",
          description: "The Apply button's text."
        }
      ]
    }
  ],
  handles: [
    "Keeps the length when the start moves, as long as the end still fits before max.",
    "Sets the end from the start with a duration chip, and lights the chip that matches the range, or none.",
    "Keeps a time that is off the step (09:10 from your data) in its select.",
    "Flags an end at or before the start on the field and in an alert, and holds Apply until it is fixed.",
    "Says the length in words with the range, \"1 hour 30 min, 9:00 to 10:30 AM\", in a polite live region."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Blocking time on a known day: focus time, office hours, a maintenance window.",
    "A filter or setting that needs a start and an end time."
  ],
  whenNotToUse: [
    "Booking against someone's free and busy times: use [Booking Card](/docs/booking-card).",
    "A range of days: use [Date Range Picker](/docs/date-range-picker)."
  ]
};

export default meta;
