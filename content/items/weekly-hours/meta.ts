import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "weekly-hours",
  title: "Weekly Hours",
  description:
    "Opening or working hours for each day of the week: open or closed per day, split shifts, ranges that run past midnight (marked next day), overlap and zero-length checks, copy a day's hours to every other open day with Undo, and the week read back in one line with the weekly total.",
  section: "Components",
  category: "Forms",
  usedFor: ["Opening hours for shops, restaurants and venues", "Support desk and on-call hours", "A person's working hours or availability in settings"],
  examples: [
    { title: "Weekly Hours", controls: ["Clock", "24-hour 12-hour"], registry: ["weekly-hours"] },
    { title: "In a form field", controls: [], registry: ["weekly-hours", "form-field"] },
  ],
  registry: ["weekly-hours"],
  props: [
    {
      title: "WeeklyHours",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "WeeklyHoursRange[]", description: "`{ day, start, end }` entries, times as \"HH:mm\". An end at or before its start runs past midnight." },
        { name: "weekdays", type: "Weekday[]", default: "Monday to Sunday", description: "Days shown, in order. Sunday night is checked against Monday only when all seven are shown." },
        { name: "defaultRange", type: "TimeRange", default: "09:00–17:00", description: "Hours a day gets when it is opened." },
        { name: "hourCycle / minuteStep", type: "12 | 24 / number", default: "24 / 15", description: "The clock of the time fields and the readback; the arrow-key step." },
        { name: "summary", type: "boolean", default: "true", description: "The one-line readback with the weekly total." },
        { name: "id / disabled / aria-*", type: "…", description: "FormField wiring: the id goes on the group, which is named by the field's label and described by the readback." },
        { name: "messages", type: "Partial<WeeklyHoursMessages>", description: "Every visible and spoken string." },
      ],
    },
    { title: "Pure helpers", rows: [{ name: "rangeProblems / summarize / weeklyMinutes / copyDay / addRange / rangeLength", type: "functions", description: "Validate, read back and edit a week without the UI (for a server check before saving)." }] },
  ],
  handles: [
    "Split shifts: + adds a range an hour after the latest one; it stays focusable and says why when nothing more fits before midnight.",
    "A range that ends at or before its start runs past midnight and is marked \"next day\"; it is checked against the next day's first hours, Sunday into Monday included.",
    "Problems sit under the range they are about: a missing time, opening and closing at the same minute, two ranges that overlap, a late range that runs into tomorrow.",
    "Copy puts a day's hours on every other open day, says how many, and offers Undo until the next change.",
    "The readback groups days with the same hours (\"Tue–Thu 11:30–14:30, 17:30–22:00\") and adds the weekly total.",
    "Focus moves to the new range's opening time when one is added, and to the range before (or the day's + button) when one is removed.",
  ],
  states: [{ state: "Copy", moves: "The readback updates and Undo appears", timing: "none" }],
  worksWith: [
    { slug: "time-picker", title: "Time Picker", note: "The time fields inside each range." },
    { slug: "timezone-picker", title: "Timezone Picker", note: "Say which zone the hours are in." },
    { slug: "form-field", title: "Form Field", note: "Label, hint and error around the week." },
  ],
  notes: [{ title: "Holidays and exceptions", paragraphs: ["This is the regular week. Keep one-off closures and special days in a separate list (a date picker per exception) and let them override these hours."] }],
  whenToUse: ["Recurring weekly hours that differ by day."],
  whenNotToUse: ["One-off dates or a repeat rule: use [Recurrence Editor](/docs/recurrence-editor) or [Date Picker](/docs/date-picker)."],
};

export default meta;
