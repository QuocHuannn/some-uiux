import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "calendar",
  title: "Calendar",
  description: "A month grid on its own: one day, a range or several days, one or two months, disabled days, paging you can control, and a slot for dots and badges under each date. Full keyboard navigation. Intl only, no date library. Date Picker and Date Range Picker are built on it.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Pick a date",
    "Review window",
    "Release freeze days",
    "Booking range",
    "Date picker body"
  ],
  examples: [
    {
      title: "Calendar",
      controls: [
        "Months",
        "1 2",
        "No weekends"
      ],
      registry: [
        "calendar"
      ],
    },
    {
      title: "Several days",
      controls: [],
      registry: [
        "calendar"
      ],
    },
    {
      title: "Controlled month",
      controls: [],
      registry: [
        "calendar"
      ],
    },
    {
      title: "Today in another time zone",
      controls: [],
      registry: [
        "calendar"
      ],
    }
  ],
  registry: [
    "calendar"
  ],
  props: [
    {
      rows: [
        {
          name: "mode",
          type: "\"range\" | \"single\" | \"multiple\"",
          default: "\"range\"",
          description: "Range: two clicks. Single: one day, kept in value.from. Multiple: a click adds or removes a day."
        },
        {
          name: "value / onValueChange",
          type: "DateRange | null, or Date[] when multiple",
          description: "A range is { from, to? }. onValueChange fires on every click; onComplete (range and single) once the range is complete."
        },
        {
          name: "months",
          type: "1 | 2",
          default: "1",
          description: "Months side by side. They stack below 640px."
        },
        {
          name: "month / defaultMonth / onMonthChange",
          type: "Date / Date / (month: Date) => void",
          description: "Control the month shown first, or only set where it opens. onMonthChange gets the 1st of the month."
        },
        {
          name: "min / max / isDateDisabled",
          type: "Date / Date / (d) => boolean",
          description: "Days that can't be picked: struck through and skipped by the mouse, not by the arrow keys."
        },
        {
          name: "today / timeZone",
          type: "Date / string",
          default: "the clock / the visitor's zone",
          description: "Which day is marked as today. timeZone takes an IANA name (\"Asia/Tokyo\") and follows the clock there; today names the day outright, which also lets the server render it. Dates stay plain calendar days either way. useToday(today, timeZone) gives the same day to your own code (null until mounted)."
        },
        {
          name: "renderDay",
          type: "(date, { selected, disabled, today, outside }) => ReactNode",
          description: "Content under the number of each day: dots, a count, a badge. It ignores the pointer, so the day stays one button."
        },
        {
          name: "showOutsideDays / fixedWeeks",
          type: "boolean / boolean",
          default: "false / true",
          description: "Draw the neighbouring months' days (one month only). fixedWeeks keeps six rows so the height never jumps."
        },
        {
          name: "weekStartsOn / locale",
          type: "number / string",
          default: "1 / browser",
          description: "0 is Sunday. Month and weekday names come from Intl."
        },
        {
          name: "autoFocus",
          type: "boolean",
          default: "false",
          description: "Focus the selected day when mounted, for a calendar inside a popover."
        }
      ]
    }
  ],
  handles: [
    "Lays out one or two months, with fixed six-week rows so the grid never jumps height when you page.",
    "Selects one day, a range or several days, and previews the range under the pointer before you commit it.",
    "Moves by keyboard: arrows, Home, End and Page Up or Down, with Enter or Space to pick, and one tab stop for the grid.",
    "Marks today by the visitor's clock, by the clock of a time zone you name, or by a day you pass in.",
    "Disables days by a function or by min and max, and keeps paging controlled or uncontrolled as you choose.",
    "Draws a slot under each date for dots and badges, so deploy days or prices show in the grid.",
    "Names weekdays, months and every day through Intl in your locale, with no date library and a Monday or Sunday start."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The grid paints as it is",
      timing: "none"
    },
    {
      state: "Month change",
      moves: "The grid enters 8px from the side you paged to",
      timing: "180ms, ease out"
    },
    {
      state: "Hover a day",
      moves: "Background and colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Select a day",
      moves: "Background, colour and ring change",
      timing: "120ms, ease out"
    },
    {
      state: "Month buttons hover",
      moves: "Background and colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The month swaps with no nudge",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "date-picker",
      title: "Date picker",
      note: "Built on it: the calendar in a popover with a field."
    },
    {
      slug: "date-range-picker",
      title: "Date range picker",
      note: "Built on it, in range mode with two months."
    }
  ],
  notes: [],
  whenToUse: [
    "A month on the page: pick a day, a range or several days, with dots or counts under dates.",
    "The grid inside your own date field, popover or schedule view."
  ],
  whenNotToUse: [
    "A date typed into a form field: use [Date Picker](/docs/date-picker).",
    "A report period with presets: use [Date Range Picker](/docs/date-range-picker)."
  ]
};

export default meta;
