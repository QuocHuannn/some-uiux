import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "time-picker",
  title: "Time Picker",
  description: "A time of day in segments you type or step with the arrow keys, with a popover of scrolling columns. 12 or 24-hour clock, minute steps, earliest and latest times, Now and Clear.",
  section: "Components",
  category: "Forms",
  usedFor: ["When a scheduled run or report fires", "Quiet hours and deploy windows", "Opening hours of a team or a queue", "A timestamp to jump to in a trace or a recording"],
  examples: [{ title: "Time Picker", controls: ["Clock", "Locale · 12-hour · 24-hour"], registry: ["time-picker"] }],
  registry: ["time-picker"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string", default: "\"\"", description: "\"HH:mm\" (or \"HH:mm:ss\" with seconds) on a 24-hour clock, like a native time input. \"\" while empty or incomplete." },
        { name: "hourCycle", type: "12 | 24", description: "The clock shown. Default: from locale, else the browser's (24 hours until hydrated)." },
        { name: "locale", type: "string", description: "BCP 47 locale; only picks the clock." },
        { name: "seconds", type: "boolean", default: "false", description: "Adds a seconds segment and column." },
        { name: "minuteStep / secondStep", type: "number", default: "1", description: "What the arrow keys step by and what the columns list. A value off the step still shows in its column." },
        { name: "min / max", type: "string", description: "Earliest and latest time. Rows outside are struck through in the columns; a typed time outside turns the field red with \"Earliest 9:00 AM\" beside it." },
        { name: "picker", type: "boolean", default: "true", description: "The clock button and its popover." },
        { name: "footer", type: "boolean", default: "true", description: "Now and Clear in the popover." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "28, 32 or 36px, the same scale as Input." },
        { name: "icon", type: "ReactNode", description: "A leading glyph inside the field." },
        { name: "disabled / readOnly / invalid", type: "boolean", default: "false", description: "Dimmed; segments you can focus but not change; red ring." },
        { name: "id", type: "string", description: "id of the hour segment, for a <label for> or Field." },
        { name: "name", type: "string", description: "Submits the value through a hidden input." },
        { name: "aria-label / aria-labelledby / aria-describedby", type: "string", description: "Names the group of segments; without them it reads the <label for> text." }
      ]
    }
  ],
  handles: [
    "Typing fills a segment and moves on once no other digit could follow: 7 becomes 07 and jumps to the minutes, 1 waits for a second digit. A colon, a dot or a space also moves on.",
    "Arrow Up and Down step a segment with wrap-around, snapping minutes to the step; Page Up and Down move minutes and seconds by about ten; Home and End go to the ends.",
    "Arrow Left and Right move between segments; Backspace empties a segment, and on an empty one goes back a segment.",
    "On a right-to-left page the time still reads left to right (14:30, hours first, in the field and in the popover columns), and Left and Right follow it; the clock button and the problem text sit on the page's end side.",
    "A and P set the period on a 12-hour clock; an hour typed without one is read as AM.",
    "Pasting \"14:30\", \"2:30 pm\", \"2pm\" or \"1430\" fills every segment at once.",
    "The popover lists hours, minutes, seconds and AM/PM in columns with the current value centred. The arrow keys move and select inside a column, Left and Right change column, digits jump, Enter closes.",
    "min and max strike out rows that are wholly outside the range and flag a typed time outside it, with the reason beside the value.",
    "Alt+Arrow Down opens the popover from any segment; Escape closes it and returns focus to the clock button."
  ],
  states: [
    { state: "Empty", moves: "Each segment shows -- in muted ink", timing: "none" },
    { state: "Segment focus", moves: "The segment takes a primary tint; the field shows its focus ring", timing: "120ms, ease out" },
    { state: "Popover", moves: "The panel fades in under the field with the selected rows centred", timing: "120ms, ease out" },
    { state: "Out of range", moves: "Red ring and \"Earliest …\" or \"Latest …\" beside the value, announced", timing: "none" },
    { state: "Disabled / read-only", moves: "Dimmed and inert / focusable but unchanged, clock button off", timing: "none" },
    { state: "Reduced motion", moves: "The popover appears without the fade", timing: "none" }
  ],
  worksWith: [
    { slug: "date-picker", title: "Date Picker", note: "Alternative: a date with a time typed in words (\"tomorrow 3pm\")." },
    { slug: "time-slots", title: "Time Slots", note: "Alternative: when only a few free times can be booked." },
    { slug: "popover", title: "Popover", note: "Used by it: the columns open in a Popover." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a group named by its label; each segment is a text input with role spinbutton, a name (Hours, Minutes, Seconds, AM/PM), its range and a value text that reads \"Empty\" when blank. Every segment is a Tab stop, as in a native time input, and the clock button follows. In the popover each column is a listbox with a single Tab stop and aria-activedescendant; the row under the cursor gets the focus ring. The out-of-range message is tied to the segments with aria-describedby and announced politely."
      ]
    }
  ],
  whenToUse: ["A time of day on its own, typed quickly or picked from a list."],
  whenNotToUse: ["A date and a time together: use the [Date Picker](/docs/date-picker) with time.", "A few bookable times: use [Time Slots](/docs/time-slots).", "A duration (2h 30m): use a [Number Field](/docs/number-field) per unit."]
};

export default meta;
