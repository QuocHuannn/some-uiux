import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "date-picker",
  title: "Date Picker",
  description: "One date, optionally with a time. Type it the way you would say it (tomorrow, next fri, 20/11, Nov 20, in 3 days, 3pm) and the field shows what it understood before you commit, or pick from the calendar and quick picks. Intl only, no date library.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Schedule a run",
    "Set a due date",
    "Pick a deploy time",
    "Filter by day"
  ],
  examples: [
    {
      title: "Date Picker",
      controls: [
        "Variant",
        "Field Button Inline"
      ],
      registry: [
        "date-picker"
      ],
    },
    {
      title: "With time and limits",
      controls: [],
      registry: [
        "date-picker"
      ],
    }
  ],
  registry: [
    "date-picker"
  ],
  props: [
    {
      rows: [
        {
          name: "value / defaultValue / onValueChange",
          type: "Date | null",
          default: "null",
          description: "The day (with the time when time is on); null when cleared."
        },
        {
          name: "variant",
          type: "\"field\" | \"button\" | \"inline\"",
          default: "\"field\"",
          description: "A typeable field with a calendar button, a field-style button, or the panel itself."
        },
        {
          name: "time / minuteStep",
          type: "boolean / number",
          default: "false / 15",
          description: "Adds a time. Typed times (3pm, 15:30, noon) and the time input both set it."
        },
        {
          name: "min / max / isDateDisabled",
          type: "Date / (d) => boolean",
          description: "Days that can't be picked; typed ones get a reason (\"Pick Nov 10, 2026 or later\")."
        },
        {
          name: "quickPicks",
          type: "boolean | { id, label, date }[]",
          default: "true",
          description: "Today, Tomorrow, Next Monday, In a week, In a month."
        },
        {
          name: "locale / weekStartsOn",
          type: "string / number",
          default: "browser / 1",
          description: "Names, formatting, and the order typed numbers are read in (20/11 or 11/20)."
        },
        {
          name: "clearable",
          type: "boolean",
          default: "true",
          description: "Emptying the field or Clear in the panel sets null."
        },
        {
          name: "size / invalid / disabled / id / name / aria-*",
          type: "",
          description: "Like the other form controls. name adds a hidden ISO value for plain forms (button variant)."
        }
      ]
    }
  ],
  handles: [
    "Reads typed text as a date: ISO, numbers in the locale's day and month order, month names, today, tomorrow, next fri and in 3 days.",
    "Shows what it understood under the caret as you type, and commits on blur or Enter; Escape drops the draft and Alt+ArrowDown opens the panel.",
    "Turns on a time with the time prop, so \"tomorrow 3pm\" or \"15:30\" typed in the field sets the hour, and a time input steps by minuteStep.",
    "Comes in three shapes through variant: a typeable field, a field-style button that opens the panel, and the panel itself inline.",
    "Disables days outside min and max or rejected by isDateDisabled, and explains a typed day it cannot use (\"Pick Nov 20, 2026 or later\").",
    "Lists quick picks beside the month grid (Today, Tomorrow, Next Monday, In a week, In a month), which you can replace with your own array."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The field paints as it is",
      timing: "none"
    },
    {
      state: "Typing",
      moves: "The parsed date or the reason it fails appears at the right of the field",
      timing: "none, at once"
    },
    {
      state: "Panel opens",
      moves: "The panel fades in under the trigger",
      timing: "120ms, opacity only"
    },
    {
      state: "Quick pick hover",
      moves: "The row background changes",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The panel appears and leaves at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "calendar",
      title: "Calendar",
      note: "Installed with it. The month grid inside the panel is this Calendar in single mode."
    },
    {
      slug: "popover",
      title: "Popover",
      note: "Installed with it. The field and button shapes open their panel in a Popover."
    },
    {
      slug: "date-range-picker",
      title: "Date range picker",
      note: "Pairs with it: use the range picker when a report needs a start and an end."
    }
  ],
  notes: [],
  whenToUse: [
    "One date in a form: a due date, a birthday, a meeting with a time.",
    "Fields where typing is faster than clicking: \"tomorrow 3pm\", \"next fri\"."
  ],
  whenNotToUse: [
    "A span of days or a report period: use [Date Range Picker](/docs/date-range-picker)."
  ]
};

export default meta;
