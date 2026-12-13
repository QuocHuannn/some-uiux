import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "activity-graph",
  title: "Activity Graph",
  description:
    "Which task each person is on right now, and whether an AI is helping them. People on the left, tasks by project on the right, and nothing between them until you point at someone: then their edges appear, with the agent sitting on the edge to the task they are on.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: ["Team live activity", "Who works with AI", "Standup at a glance", "Project pulse", "Agent adoption"],
  examples: [
    { title: "Activity Graph", controls: ["Range", "15m 1h Today", "Play live"], registry: ["activity-graph"] },
    { title: "A person pinned", controls: [], registry: ["activity-graph"] },
    { title: "Narrow", controls: [], registry: ["activity-graph"] },
    { title: "Your own rules", controls: [], registry: ["activity-graph"] },
  ],
  registry: ["activity-graph"],
  props: [
    {
      rows: [
        {
          name: "actors / objects / events",
          type: "ActivityActor[] / ActivityObject[] / ActivityEvent[]",
          description:
            "People get a row each; agents show as the helper on a task. Actors are { id, name, kind: \"person\" | \"agent\", initials?, src? }, objects are { id, kind, label, short?, group?, href? }, events are { id, actorId, objectId, at, verb? }.",
        },
        { name: "range / defaultRange / onRangeChange / ranges", type: "\"15m\" | \"1h\" | \"today\"", default: "\"1h\"", description: "The window. ranges sets the options; an empty list hides the switch." },
        { name: "now", type: "number", default: "the clock", description: "The end of the window. Default: the clock, refreshed every 30 seconds and on every new event." },
        {
          name: "currentWindow / currentOf / pairsOf",
          type: "number / (actorId, events) => id | null | undefined / (personId, events) => string[] | undefined",
          default: "10 min",
          description: "What counts as on a task now, and which agents help. Return undefined to keep the derived answer.",
        },
        { name: "selected / defaultSelected / onSelect", type: "string | null", default: "null", description: "The pinned person." },
        { name: "groupBy", type: "\"group\" | \"kind\" | (o) => string", default: "\"group\"", description: "How tasks are grouped." },
        { name: "onOpenTask", type: "(task) => void", description: "Click or Enter on a task row. Tasks with an href are links either way." },
        {
          name: "maxPerGroup / narrowAt / live / header / className",
          type: "number / number / boolean / ReactNode | false / string",
          default: "5 / 720 / true / \"Activity\"",
          description:
            "Rows per group before +N more (the focused person's always show); the width below which edges go; the brief mark on a task that just got an event; the title.",
        },
      ],
    },
  ],
  handles: [
    "Puts each person on the task they are on now, with the agent helping them or a quiet solo, and how long ago they last touched it.",
    "Groups every task touched in the window by project, with the person on it and the agent beside them, or the agent working alone.",
    "Draws nothing between them at rest. Hover or focus a person to preview their edges, click or Enter to pin them, Esc to clear.",
    "Draws a solid accent edge to the current task with the agent sitting on it, and dashed muted edges to the tasks touched earlier.",
    "Switches the window between 15 minutes, an hour and today, and keeps people in your order so rows never jump while events arrive.",
    "Drops the edges on narrow screens: picking a person filters the task list to theirs, current first, with the agent inline.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves. No edges", timing: "none" },
    { state: "Hover or focus a person", moves: "Their edges fade in, the other rows dim", timing: "120ms opacity" },
    { state: "Pin a person", moves: "The row stays marked and the edges stay after the pointer leaves", timing: "none" },
    { state: "Another person", moves: "The old edges go, the new ones fade in", timing: "120ms opacity" },
    { state: "New event", moves: "The task row gets a muted fill for a moment; edges follow their rows without a fade", timing: "1.2s, no motion" },
    { state: "Narrow", moves: "No edges; the task list filters to the person", timing: "none" },
    { state: "Reduced motion", moves: "Edges and dimming land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-graph", title: "Agent Graph", note: "The structure of one run, when a task needs a closer look." },
    { slug: "segmented-control", title: "Segmented Control", note: "The 15m, 1h and Today switch." },
    { slug: "avatar", title: "Avatar", note: "People rows and the marks on each task." },
  ],
  notes: [],
  whenToUse: [
    "A team page that answers who is on which task right now, and whether an agent is helping them.",
    "Seeing at a glance how a team works with AI across projects this hour or today.",
  ],
  whenNotToUse: [
    "The structure of one run: which agent called which: use [Agent Graph](/docs/agent-graph).",
    "When each agent worked, on a time axis: use [Agent Lanes](/docs/agent-lanes).",
    "Activity density by hour, with no who or what: use [Heatmap](/docs/heatmap).",
  ],
};

export default meta;
