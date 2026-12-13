import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "schedule-card",
  title: "Schedule Card",
  description: "A recurring task an agent proposes in its reply: pick how often, see the next three runs, create it, and from then on pause or resume it, run it now and read the recent runs in the same card.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["A report, digest or check an agent should repeat", "Backups, syncs and other jobs set up from chat", "Reminders the person asked for", "Pausing or rerunning a job without leaving the thread"],
  examples: [
    { title: "Schedule Card", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["schedule-card"] },
    { title: "Running, with history", controls: [], registry: ["schedule-card"] },
  ],
  registry: ["schedule-card"],
  props: [
    {
      rows: [
        { name: "namerequired", type: "string", default: "required", description: "What runs. Names the card and the pause switch." },
        { name: "cadencesrequired", type: "ScheduleCadence[]", default: "required", description: "{ id, label, summary, next }. With more than one, a segmented control picks between them. `next` is a list of formatted times; three are shown before creation, the first after." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "The chosen cadence id." },
        { name: "timezone", type: "string", description: "Written after the summary (\"Lisbon time\"). Times come formatted, so the card never guesses a zone." },
        { name: "description", type: "ReactNode", description: "A line on what the task does." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The schedule exists: the card shows the switch, the next run, the history and Run now." },
        { name: "onSubmit / submitLabel", type: "(cadenceId) => void | Promise<unknown> / string", default: '"Create schedule"', description: "Creates it. A promise keeps the button busy; a rejection keeps the card open with the reason." },
        { name: "enabled / defaultEnabled / onEnabledChange", type: "boolean", default: "true", description: "Running or paused. Paused, the next run reads \"Paused, nothing will run\"." },
        { name: "history", type: "ScheduleRun[]", description: "{ id, at, ok, note? }, newest first: a check or a cross and a word for each run." },
        { name: "onRunNow", type: "() => void | Promise<unknown>", description: "Shows Run now once the schedule exists. A promise keeps it busy." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Read only, without buttons or switch changes." },
      ],
    },
  ],
  handles: [
    "Shows the next runs for the cadence picked, so the person sees exactly when it will happen before creating it.",
    "Turns into the running schedule on the same card: a switch to pause and resume, the next run and the recent runs.",
    "Marks each run with a check or a cross and a word, never colour alone, and says pause, resume and run started politely.",
    "Shows a slow create or run on its button and keeps the card open with the reason when creating fails.",
  ],
  states: [
    { state: "Pick a cadence", moves: "The segment slides; the next runs change", timing: "120ms" },
    { state: "Creating", moves: "The button shows a spinner", timing: "Until the promise settles" },
    { state: "Created", moves: "The switch, the history and Run now appear", timing: "Instant" },
    { state: "Pause", moves: "The switch slides; the next run reads Paused", timing: "180ms" },
    { state: "Reduced motion", moves: "Switch and segments jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "event-calendar", title: "Event Calendar", note: "The schedule's runs on a calendar." },
    { slug: "option-list", title: "Option List", note: "When the choice is not about time." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent offers to repeat a task, and the person should confirm when and be able to pause it later.",
  ],
  whenNotToUse: [
    "Booking one meeting at a time: use [Time Slots](/docs/time-slots).",
    "A full calendar of events: use [Event Calendar](/docs/event-calendar).",
  ],
};

export default meta;
