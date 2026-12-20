import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cron-input",
  title: "Cron Input",
  description:
    "A cron field that answers the two questions people have while typing one: when will this run, and what did I get wrong. It reads the schedule back in a sentence, lights up the field the caret is in, marks the exact characters of a mistake with a plain reason, and lists the next runs in a chosen time zone, calling out the runs a daylight-saving change moves or merges.",
  section: "Components",
  category: "Forms",
  usedFor: ["Scheduled jobs, syncs and reports in an admin console", "Cron triggers for agents, workflows and webhooks", "Reviewing a schedule someone else wrote before it ships"],
  examples: [
    { title: "Cron Input", controls: ["Clock", "Locale · 12-hour · 24-hour"], registry: ["cron-input"] },
    { title: "Mistakes and clock changes", controls: ["Try", "02:30 daily · 01:30 daily · Hourly :30 · 30 February · Wrapped range · Quartz L · Six fields · 13th or Friday", "Clocks", "Spring forward · Fall back"], registry: ["cron-input"] },
  ],
  registry: ["cron-input"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string / string / (value, change) => void", description: "The cron text as typed; shortcuts such as @daily stay as written. `change` carries valid, the parsed schedule, the readback sentence or the problem." },
        { name: "timeZone / defaultTimeZone / onTimeZoneChange", type: "string", description: "IANA zone the runs are read in. Default: the device's zone once mounted, UTC before." },
        { name: "zonePicker", type: "boolean", default: "true", description: "A Timezone Picker in the runs header; false shows the zone and its offset as text." },
        { name: "presets", type: "CronPreset[] | false", default: "DEFAULT_CRON_PRESETS", description: "Chips under the field ({ label, value }); the chip matching the value is pressed." },
        { name: "runs", type: "number", default: "5", description: "How many next runs to list; 0 hides the list." },
        { name: "from", type: "Date | number", description: "List runs after this instant instead of now." },
        { name: "hourCycle / locale", type: "12 | 24 / string", description: "Clock for the readback and the runs; dates use the locale." },
        { name: "announce", type: "boolean", default: "true", description: "Reads the sentence or the problem out politely once typing pauses for 0.8s. Turn off when many sit on one page." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "28, 32 or 36px, the same scale as Input." },
        { name: "disabled / readOnly / invalid", type: "boolean", description: "Dimmed; selectable but fixed; a red ring from outside (a parse problem sets it too)." },
        { name: "id / name / aria-*", type: "string", description: "Go on the text field, so FormField and <label for> wire it up and forms submit the text." },
        { name: "parseCron / describeCron / nextCronRuns", type: "pure functions", description: "The parser, the sentence and the zoned runs on their own, safe on the server." },
      ],
    },
  ],
  handles: [
    "Numbers, names (JAN–DEC, SUN–SAT), *, ranges, steps (*/15, 0-30/5, 5/10), lists, 0 or 7 for Sunday, MON-SUN, and the @hourly … @yearly shortcuts.",
    "Every mistake names the field and selects its characters on the ruler: “Hour 24 is out of range: use 0–23 (midnight is 0)”, “22-2 runs backwards. Cron ranges can't wrap around: write 22-23,0-2”, six fields, @reboot, Quartz L, W and #.",
    "Refuses schedules that can never run (30 February, 31 April) and says why; notes the ones that skip months, need a leap year, or restart each hour with a short gap (*/7).",
    "Says out loud that a day of the month and a weekday together mean either one (Vixie cron's rule), follows Vixie when one of them starts with *, and warns when a full range such as 0-6 makes the OR match every day.",
    "Lists the next runs on the zone's wall clock across daylight saving: a fixed time skipped by a spring-forward runs right after the jump, a fixed time in a repeated hour runs once, and a schedule whose minute or hour field starts with * (*/15, hourly) follows the clock, as Vixie cron does; each such run carries a sentence.",
    "The ruler cell under the caret lights up as you move through the text; pressing a cell selects that field.",
  ],
  states: [
    { state: "Valid", moves: "Readback sentence with a clock glyph; runs listed with relative times", timing: "instant" },
    { state: "Problem", moves: "Red ring, the field's ruler cell turns red, the reason rises in under the field", timing: "180ms, ease out" },
    { state: "Clock change", moves: "An amber line under the run it moves or merges", timing: "none" },
    { state: "Empty", moves: "A muted line explaining the five fields; skeleton rows in the runs list", timing: "none" },
    { state: "Before mount", moves: "Skeleton rows until the browser's clock and zone are known", timing: "none" },
    { state: "Reduced motion", moves: "Messages swap without the rise", timing: "0ms" },
  ],
  worksWith: [
    { slug: "recurrence-editor", title: "Recurrence Editor", note: "Alternative: calendar events that repeat by day, week, month or year (RRULE), edited with controls." },
    { slug: "timezone-picker", title: "Timezone Picker", note: "Used by it: the zone in the runs header." },
    { slug: "form-field", title: "Form Field", note: "Gives it a label, a hint and an error line." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The text field is the only Tab stop; the ruler is a pointer helper and hidden from screen readers, because the readback already says which field is wrong. The field points aria-describedby at the readback and the notes, so its description is always the current sentence or problem. A polite live region repeats it after typing pauses (preset chips announce at once). Presets are toggle buttons with aria-pressed.",
      ],
    },
    {
      title: "Which cron",
      paragraphs: [
        "Five fields as Vixie cron and most schedulers read them. Seconds, years and the Quartz extensions (L, W, #) are refused with a reason rather than guessed at; ? is accepted as * in the day fields.",
      ],
    },
  ],
  whenToUse: ["People who know cron, or who paste one, and need to see what it means before it runs.", "Times within a day (every 15 minutes, 09:00–17:00 on weekdays)."],
  whenNotToUse: ["Calendar events people repeat with controls (every second Tuesday, last weekday): use the [Recurrence Editor](/docs/recurrence-editor).", "A single time of day: use the [Time Picker](/docs/time-picker)."],
};

export default meta;
