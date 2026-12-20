import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "recurrence-editor",
  title: "Recurrence Editor",
  description:
    "Edit how an event repeats with plain controls, then check the result three ways: a sentence (“Every 2 weeks on Tuesday and Thursday at 10:30”), the RRULE a calendar stores, and the next dates in the event's own time zone. Months without a 31st, leap days, a start that doesn't fit the rule and daylight-saving moves are spelled out; any date can be skipped and restored; a pasted RRULE is read in, and mistakes in it are explained.",
  section: "Components",
  category: "Forms",
  usedFor: ["Recurring meetings, shifts and maintenance windows", "Repeating tasks, invoices and reminders", "Importing or reviewing an RRULE from another calendar"],
  examples: [
    { title: "Recurrence Editor", controls: ["Clock", "Locale · 12-hour · 24-hour"], registry: ["recurrence-editor"] },
    { title: "Awkward rules", controls: ["Rule", "The 31st · Last weekday · 29 February · Friday 13th · Count + skips · 02:30 in New York · Hourly"], registry: ["recurrence-editor"] },
  ],
  registry: ["recurrence-editor"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string / string / (rule, change) => void", default: "\"FREQ=WEEKLY\"", description: "The RRULE, with or without “RRULE:” (kept as you wrote it). `change` carries valid, the parsed rule and the sentence, or the problem." },
        { name: "start / defaultStart / onStartChange", type: "string", description: "The first occurrence as a wall time, “YYYY-MM-DDTHH:mm”, in `timeZone`. Default: the next whole hour, once mounted." },
        { name: "editStart", type: "boolean", default: "true", description: "Show the start date, time and zone fields." },
        { name: "timeZone / defaultTimeZone / onTimeZoneChange", type: "string", description: "IANA zone the event repeats in. Default: the device's zone." },
        { name: "zonePicker", type: "boolean", default: "true", description: "A Timezone Picker beside the start." },
        { name: "exdates / defaultExdates / onExdatesChange", type: "string[]", description: "Skipped dates as “YYYY-MM-DD”, kept apart from the rule (store them as EXDATE)." },
        { name: "preview", type: "number", default: "5", description: "How many upcoming dates to list; 0 hides the list." },
        { name: "showRule", type: "boolean", default: "true", description: "The rule as text with Edit, to type or paste an RRULE." },
        { name: "hourCycle / locale", type: "12 | 24 / string", description: "Clock and date formats." },
        { name: "announce", type: "boolean", default: "true", description: "Reads the new sentence politely after each change." },
        { name: "disabled / id / name / aria-*", type: "", description: "id names the group through FormField's label; name submits the rule in a hidden input." },
        { name: "parseRRule / formatRRule / expandRRule / describeRRule", type: "pure functions", description: "The parser, the writer, the zoned expansion (COUNT, UNTIL, EXDATE) and the sentence, safe on the server." },
      ],
    },
  ],
  handles: [
    "FREQ DAILY to YEARLY with INTERVAL, BYDAY (2TU, -1FR), BYMONTHDAY (negative from the end), BYMONTH, BYSETPOS, WKST, COUNT and UNTIL; X- parts are kept as written.",
    "Monthly choices from the start date: day 21, the 3rd Monday, the last Monday, the last day, the last weekday. A rule the controls can't show is offered as “As written” and still previewed exactly.",
    "Says what the calendar does to a rule: months without a 31st are skipped, 29 February comes every four years, a start off the rule is not an occurrence.",
    "Keeps the wall-clock time across daylight saving in the event's zone; a time skipped by a spring-forward moves forward by the gap and a repeated time takes its first pass, as RFC 5545 asks, each with a line under the date.",
    "Skip and Restore on every listed date; skipped dates further out are chips you can restore. Skipped dates still count toward COUNT, and it says so.",
    "Edit opens the rule as text: “FREQ=HOURLY repeats within a day…”, “UNTIL 20270230: February 2027 has 28 days”, “A numbered weekday (2TU) only works with FREQ=MONTHLY or YEARLY”. Enter applies, Escape cancels, focus returns to Edit.",
  ],
  states: [
    { state: "Valid", moves: "Sentence, notes and the next dates in the card", timing: "instant" },
    { state: "Invalid rule", moves: "The controls rest, the reason rises in where the sentence was", timing: "180ms, ease out" },
    { state: "Skipped date", moves: "Struck through, muted, the button reads Restore", timing: "instant" },
    { state: "Never", moves: "A red line under Next dates", timing: "none" },
    { state: "Before mount", moves: "Skeleton rows until today's date and the device zone are known", timing: "none" },
    { state: "Reduced motion", moves: "Messages swap without the rise", timing: "0ms" },
  ],
  worksWith: [
    { slug: "cron-input", title: "Cron Input", note: "Alternative: machine schedules within a day, written as cron." },
    { slug: "timezone-picker", title: "Timezone Picker", note: "Used by it: the event's zone." },
    { slug: "date-picker", title: "Date Picker", note: "Used by it: the start and the last date." },
    { slug: "time-picker", title: "Time Picker", note: "Used by it: the start time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The editor is a group named by its FormField label (or aria-label) and described by the sentence, so moving into it reads what the rule does. Weekdays are toggle buttons with full names; the last chosen day can't be turned off and says so. Skip buttons carry the date in their name, and the name starts with the visible word (Skip or Restore), so a voice command for the label works. A polite live region reads the new sentence after each change and confirms skips and restores; restoring the last chip moves focus to the Next dates heading.",
      ],
    },
    {
      title: "What is stored",
      paragraphs: [
        "Store the rule, the start with its zone, and the skipped dates: DTSTART;TZID=…, RRULE:… and EXDATE:… in iCalendar terms. UNTIL is written in UTC for the end of the chosen day in the event's zone, as RFC 5545 asks when the start has a zone.",
      ],
    },
  ],
  whenToUse: ["Events people repeat on a calendar: every weekday, the 2nd Tuesday, the last day of the month, ten times."],
  whenNotToUse: ["Machine schedules within a day (every 15 minutes, 09:00–17:00): use the [Cron Input](/docs/cron-input).", "A single date: use the [Date Picker](/docs/date-picker)."],
};

export default meta;
