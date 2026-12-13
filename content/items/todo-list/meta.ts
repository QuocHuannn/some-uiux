import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "todo-list",
  title: "Todo List",
  description: "An agent's running to-do list: the task in progress reads as it happens (\"Adding the proration line\"), finished tasks strike through and settle into a Done group, failed ones keep their reason, new ones flash in, and the whole list folds to one line that still shows what is running.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the to-do list a coding agent keeps while it works", "Follow which task is running now", "See what failed and why", "Keep a long list short in a chat thread"],
  examples: [
    { title: "Todo List", controls: [], registry: ["todo-list"] },
    { title: "Failed, cancelled and folded", controls: [], registry: ["todo-list"] },
    { title: "Collapsed and empty", controls: [], registry: ["todo-list"] },
  ],
  registry: ["todo-list"],
  props: [
    {
      rows: [
        { name: "items", type: "TodoItem[]", description: "{ id, text, activeText?, status, description?, reason? }, in the agent's order. The same shape as a todo-write tool's input." },
        { name: "status", type: "\"pending\" | \"active\" | \"done\" | \"failed\" | \"cancelled\"", description: "Shown as an icon with a spoken name, never by colour alone. Cancelled tasks do not count toward the total." },
        { name: "activeText", type: "string", default: "text", description: "How the running task reads, e.g. \"Adding the proration line\" for \"Add the proration line\"." },
        { name: "title", type: "ReactNode", default: "\"To-dos\"", description: "Heading of the list; the header button opens and closes it." },
        { name: "revision", type: "number", description: "The list's version when the agent rewrites it, shown as \"rev 3\" next to the count." },
        { name: "maxVisible", type: "number", default: "all", description: "Open tasks shown before \"Show N more\". The running task and failed tasks always show." },
        { name: "groupDone", type: "boolean", default: "true", description: "Move finished and cancelled tasks into a Done group. False keeps them in place." },
        { name: "settleMs", type: "number", default: "700", description: "How long a finished task stays struck through in place before it moves to Done." },
        { name: "defaultDoneOpen", type: "boolean", default: "false", description: "The Done group starts open." },
        { name: "defaultOpen", type: "boolean", default: "true", description: "The list starts open. Closed, the header shows the running task." },
        { name: "empty", type: "ReactNode", default: "\"No to-dos yet.\"", description: "Shown when items is empty." },
      ],
    },
  ],
  handles: [
    "Counts done of total (cancelled tasks left out) with a thin progress bar that turns green when everything is done.",
    "Reads the running task in its \"-ing\" form with a spinner, and keeps it visible even when the list is folded or closed.",
    "Leaves a finished task struck through where it was for a beat, then moves it into a Done group, so the eye can follow it.",
    "Keeps a failed task in the open list with its reason, and a cancelled one struck through with why.",
    "Flashes a task the agent adds mid-run once, and slides rows in and out as the list changes.",
    "Announces the running task, a failure and the end of the list in one polite live region.",
  ],
  states: [
    { state: "Task finishes", moves: "Its check draws, the text strikes through, then the row collapses out and enters Done", timing: "base; settle 700 ms" },
    { state: "Task fails", moves: "Its cross shakes once", timing: "slow" },
    { state: "Task added", moves: "The row slides in and its background flashes once", timing: "base" },
    { state: "List or Done group opens", moves: "Folds by height", timing: "base; instant with reduced motion" },
  ],
  worksWith: [
    { slug: "agent-plan", title: "Agent Plan", note: "A numbered plan with sub-steps and approval, before the run." },
    { slug: "checkpoint-history", title: "Checkpoint History", note: "Restore points saved as the tasks finish." },
    { slug: "test-results", title: "Test Results", note: "The result of a \"Run the tests\" task." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The heading holds a button with aria-expanded that opens and closes the list. Each status icon has a name (To do, In progress, Done, Failed, Cancelled). The open and done tasks are two labelled lists; Show more and the Done group are buttons with aria-expanded. A polite live region says what is running now and when the list is done, not every change.",
        "With reduced motion the spinner stops, rows appear and leave without sliding and the folds open at once; finished tasks still move to Done after the settle time.",
      ],
    },
  ],
  whenToUse: ["The to-do list a coding agent writes and updates while it works, shown in the thread or a side panel.", "A short live checklist where the reader mostly wants to know what is running and what failed."],
  whenNotToUse: ["A plan to approve before the agent starts, with numbered steps and sub-steps: use [Agent Plan](/docs/agent-plan).", "A user's own task list they edit: use a list with checkboxes."],
};

export default meta;
