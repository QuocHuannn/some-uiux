import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "automations",
  title: "Automations",
  description: "Agent jobs that run on their own, as a managed list: what starts each one (a schedule, an event from a connected tool, a webhook), when it runs next, its last eight runs at a glance, Run now beside an on/off switch, and a sheet with the instructions, the next three runs, totals and the run history.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["Scheduled reports, digests and clean-ups run by agents", "Agents that react to events: a new issue, a failed payment, a deploy", "Seeing at a glance which jobs failed last time", "Halting a run that is going wrong"],
  examples: [
    { title: "Automations", controls: ["Run now", "Starts, Fails", "Data", "Five automations Empty"], registry: ["automations"] },
    { title: "Read only, one automation", controls: [], registry: ["automations"] },
  ],
  registry: ["automations"],
  props: [
    {
      rows: [
        { name: "automationsrequired", type: "Automation[]", default: "required", description: "{ id, name, prompt, trigger, enabled, agent?, runs?, stats?, disabledReason? }. runs are newest first; the list shows the last eight as a strip." },
        { name: "trigger", type: "AutomationTrigger", description: "{ kind: \"schedule\", summary, next?, timezone? } | { kind: \"event\", summary, source, event, filter? } | { kind: \"webhook\", summary, url? }. Times arrive formatted, so nothing guesses a time zone." },
        { name: "runs", type: "AutomationRun[]", description: "{ id, at, status, duration?, note? }. status is \"succeeded\" | \"failed\" | \"skipped\" | \"running\" | \"halted\"." },
        { name: "onEnabledChange", type: "(id, enabled) => void", description: "The switch in the row and in the details." },
        { name: "onRunNow", type: "(id) => void | Promise<unknown>", description: "Shows Run now (row, menu and details). A promise keeps it busy; a rejection shows its message on the row. Off automations cannot be run." },
        { name: "onHalt", type: "(id, runId) => void", description: "Shows Halt next to a running run in the details." },
        { name: "onDelete", type: "(id) => void", description: "In the row menu and the details; asks to confirm first." },
        { name: "onCreate", type: "() => void", description: "Shows New automation in the header and the empty state." },
        { name: "openId / defaultOpenId / onOpenChange", type: "string | null", description: "Whose details sheet is open." },
        { name: "title / description", type: "ReactNode", default: "\"Automations\"", description: "The header." },
        { name: "helpers", type: "runsSummary, triggerLine, RUN_LABEL", description: "The words the list uses, for a tooltip or a notification." },
      ],
    },
  ],
  handles: [
    "Searches names, instructions and triggers, and filters by trigger kind with counts, with a clear way back when nothing matches.",
    "Draws the last eight runs as bars whose height and colour both carry the result, and reads them out as a sentence.",
    "Puts the next run beside a schedule and the event beside an event trigger, so each row says when it will act.",
    "Says why an automation is off when the system turned it off, not only that it is.",
    "Announces Run now, on, off and delete politely, and keeps a failed Run now on the row with its reason.",
    "Stacks the row at phone widths: name and trigger on top, runs and controls under it.",
  ],
  states: [
    { state: "Run now", moves: "The play button spins", timing: "Until the promise settles" },
    { state: "Running run", moves: "The newest bar pulses; its glyph spins", timing: "Loop" },
    { state: "Open details", moves: "The sheet slides in from the right", timing: "180ms" },
    { state: "Reduced motion", moves: "No spin, pulse or slide", timing: "0ms" },
  ],
  worksWith: [
    { slug: "schedule-card", title: "Schedule Card", note: "How an agent proposes a new automation in chat." },
    { slug: "event-calendar", title: "Event Calendar", note: "Scheduled runs laid out on a calendar." },
    { slug: "agent-builder", title: "Agent Builder", note: "Configuring the agent an automation runs as." },
  ],
  notes: [{ title: "Accessibility", paragraphs: ["Each row's name opens the details sheet; Run now, the switch and the menu are separate controls named for the automation. The run strip is an image whose name is the summary sentence, so heights and colours are never the only signal.", "The sheet and the delete confirmation trap focus and close on Escape. Run now, on, off and delete are announced politely; a failed Run now is an alert on its row."] }],
  whenToUse: ["A product where agents run on schedules or events and people need to see, pause and trigger them."],
  whenNotToUse: [
    "Proposing one recurring task inside a reply: use [Schedule Card](/docs/schedule-card).",
    "Building the steps of a workflow: use [Workflow Builder](/docs/workflow-builder).",
  ],
};

export default meta;
