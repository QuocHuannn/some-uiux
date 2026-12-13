import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "milestone-track",
  title: "Milestone Track",
  description: "The milestones of a project in one row, each with its progress, its date and what is left. Pick one to filter the tasks under it, pick it again to show all of them.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Project overview", "Release plan", "Launch checklist by phase", "Filtering tasks by milestone", "Roadmap strip on a dashboard"],
  examples: [
    { title: "Milestone Track", controls: [], registry: ["milestone-track"] },
    { title: "Done, active and late", controls: [], registry: ["milestone-track"] },
  ],
  registry: ["milestone-track"],
  props: [
    {
      rows: [
        { name: "milestones", type: "{ id, title, due, state, progress?, meta? }[]", description: "In order. due is the date as you want it read; state is done, active, upcoming or late; progress is 0 to 1." },
        { name: "value / onValueChange", type: "string | null / (id | null) => void", description: "The picked milestone, or null for all. Picking the picked one again sends null." },
        { name: "controls", type: "string", description: "The id of the list the track filters, for aria-controls." },
        { name: "label", type: "string", default: "\"Milestones\"", description: "The accessible name of the group." },
        { name: "className", type: "string", description: "On the row." },
      ],
    },
  ],
  handles: [
    "Puts every milestone of a project in one row: a hairline of progress on top, the title, the date and what is left.",
    "Works as a filter: pick a milestone and the list under it narrows, pick it again and everything shows. The value is the milestone id or null.",
    "Reads the state at a glance: done milestones are quiet, the active one carries the accent, a late one reads its date in red.",
    "Moves with the arrow keys, Home and End along one tab stop, and each milestone says whether it is picked (aria-pressed) and which list it controls.",
    "Scrolls sideways on a phone with snap points, so five milestones fit a 390px screen without wrapping.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves", timing: "none" },
    { state: "Pick a milestone", moves: "Its cell takes the muted fill and ring", timing: "120ms, ease out" },
    { state: "Hover", moves: "A light fill", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "Changes are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "grouped-list", title: "Grouped List", note: "The tasks the track filters." },
    { slug: "gantt-timeline", title: "Gantt Timeline", note: "The same milestones on a day grid." },
  ],
  notes: [{ title: "Done, active and late", paragraphs: ["Done draws a full green line and a quiet title, active and upcoming carry the accent as far as they got, late turns the line and the date red. Progress is 0 to 1; meta replaces the default note after the date."] }],
  whenToUse: [
    "The milestones of a project in one row, picked to filter the tasks under them.",
    "A strip of phases with how far each got, on an overview or a dashboard.",
  ],
  whenNotToUse: [
    "Steps of a form someone walks through: use [Stepper](/docs/stepper).",
    "Milestones on a day grid: use [Gantt Timeline](/docs/gantt-timeline).",
  ],
};

export default meta;
