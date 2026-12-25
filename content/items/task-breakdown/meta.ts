import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "task-breakdown",
  title: "Task Breakdown",
  description:
    "Turn one sentence of goal into a plan you can file. Press Plan it and the drafted tasks land one by one: how many working days each takes, who has it and which tasks come before it. Every row carries a small bar on a shared timeline, so tasks that can run side by side overlap, the longest chain is drawn solid and a line marks the deadline; the summary says when the plan ships and how many working days are spare or short. Drag a grip or use the arrow keys to reorder, edit a title and estimate in place or ask for a rewrite, then file the tasks in your tracker one by one, with each key landing on its row.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Scoping a goal into tasks inside a project or planning tool", "Seeing whether a plan still lands before its due day as people adjust it", "Filing AI-drafted work in a tracker after a review step"],
  examples: [
    { title: "Task Breakdown", controls: ["Demo", "Start over"], registry: ["task-breakdown", "button"] },
    { title: "Your planner and tracker", controls: ["Filing", "Works One fails once", "Last call"], registry: ["task-breakdown", "segmented-control"] },
  ],
  registry: ["task-breakdown"],
  props: [
    {
      rows: [
        { name: "defaultGoal / defaultPlan", type: "string / PlanTask[]", default: "a data export before an audit / none", description: "A PlanTask is { id, title, estimate (working days, half-day steps), owner? (a person id), after: task ids }. A card opened with a plan shows it straight away and never drafts on its own." },
        { name: "people", type: "{ id, name, avatar? }[]", default: "four sample people", description: "Who tasks can belong to; a task's owner id picks the face. Initials stand in when there is no photo." },
        { name: "draftPlan", type: "(goal, signal) => Promise<PlanTask[]>", description: "Your planner. Its tasks land row by row when the promise settles; Stop aborts it and leaves no half plan behind. An Error's message appears under the goal. Without it only the sample goal is planned: your own card shows defaultPlan, with the goal as its heading." },
        { name: "rewriteTask", type: "({ task, goal, plan }, signal) => Promise<TaskPatch>", description: "A second take on one task. TaskPatch may hold title, estimate, owner and after; anything left out stays as it was, and the id never changes. Without it only the sample can be rewritten." },
        { name: "fileIssue / trackerName", type: "(task, signal) => Promise<{ key, url }> / string", default: '— / "the tracker"', description: "Files one task. The card goes down the list in order; when one fails, its row keeps the message and a Retry while the others carry on. Without it only the sample creates issues, with keys from EXP-101." },
        { name: "startDate / deadline", type: "ISO day strings", default: '"2027-02-08" / "2027-02-26"', description: "Day one of the plan and the ship-by day. Weekends are skipped; the summary counts spare or late working days against the deadline." },
        { name: "model", type: "string", description: "Named in the footer (\"Drafted with …\")." },
        { name: "autoStart", type: "boolean", default: "true without defaultPlan", description: "Drafts once, without announcing it, the first time the card scrolls into view. Needs a goal, and draftPlan for your own." },
        { name: "onPlanChange / onFiled", type: "(plan) => void / (issues) => void", description: "The plan after any edit, move, rewrite or finished draft; then, once, the issue refs of every task by id when filing is complete." },
        { name: "schedulePlan / outOfOrder / addWorkdays / workdaysBetween", type: "functions", description: "The schedule maths the card draws, exported: earliest starts from the after lists, the critical chain, effort, ship day and slack." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of defaultGoal, defaultPlan, draftPlan, people, startDate or deadline is given. Pass one, and what is missing is left out. Without both dates the plan shows order and lengths only." },
      ],
    },
  ],
  handles: [
    "Earliest starts follow the after lists only, so independent tasks overlap on the timeline; the chain that sets the ship date is drawn solid",
    "A task listed above something it needs gets an amber Needs 4 first note until it is moved",
    "Reorder by dragging the grip (mouse, pen or touch) or with arrow keys, Home and End on the grip; the other rows glide out of the way",
    "Edit opens the title and estimate in place: Enter saves, Escape cancels, estimates round to half days between 0.5 and 60",
    "While a plan drafts, skeleton rows hold the space; Plan it and Stop are one button and a double press is ignored",
    "Tasks are filed top to bottom, each key links from its row; a failed one keeps its message with Retry and the footer counts what is left",
    "Long titles wrap; under 560px of card width the timeline column hides and under 440px the estimate and owner move under the title",
  ],
  states: [
    { state: "Drafting", moves: "Shimmering summary, pulsing skeleton rows", timing: "until draftPlan settles" },
    { state: "Landing", moves: "Rows slide in one after another; the summary and timeline grow with them", timing: "230ms apart" },
    { state: "Reordering", moves: "The dragged row lifts and follows the pointer, the others glide; release settles it", timing: "410ms glide, 180ms settle" },
    { state: "Rewriting", moves: "The row's title shimmers, then the new text settles in", timing: "until rewriteTask settles" },
    { state: "Late plan", moves: "Summary and overdue bars turn red with a warning icon and the number of days late", timing: "instant" },
    { state: "Reduced motion", moves: "The plan lands at once and nothing glides; every state, warning and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "gantt-timeline", title: "Gantt Timeline", note: "Where the filed tasks can be scheduled in detail." },
    { slug: "agent-plan", title: "Agent Plan", note: "For steps an agent will carry out itself." },
    { slug: "issue-composer", title: "Issue Composer", note: "For filing a single task by hand." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The goal field names the card, and the tasks form an ordered list. A grip's name gives its task, where it sits and how to move it with the keyboard, and every move speaks the new position. Rewrite and Edit say which task number they act on.",
        "Warnings pair an icon with words (late plans, tasks out of order) and filed tasks show their key, so colour carries nothing alone. The timeline is told in words, from start through deadline to the plan's end; the small bars on each row are decoration, since the summary already states every date they show.",
        "Focus never falls to the page: Plan it and Stop share one button, Edit hands focus to the title field and back to Edit, Retry hands it to the row's new issue link, and drafting again while a row has focus moves focus to the goal first.",
        "A polite region speaks the reader's own actions (drafting, the drafted plan with its ship day, saves, moves, rewrites, filing) and notes when nothing real happened. The sample's first automatic draft is silent.",
      ],
    },
  ],
  whenToUse: ["Someone has a goal and wants it broken into estimated, owned and ordered tasks for a tracker.", "Watching a plan's ship day while people change it."],
  whenNotToUse: [
    "Steps an agent will run itself, checked off live: use [Agent Plan](/docs/agent-plan).",
    "A board or backlog across many projects: use [Kanban Board](/docs/kanban-board).",
    "One task from one prompt: use [Issue Composer](/docs/issue-composer).",
  ],
};

export default meta;
