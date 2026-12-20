import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-coding-workspace",
  title: "Coding Workspace",
  description:
    "A workspace for a team that ships with coding agents across several repositories, on the App Shell. Six screens share one task list: an overview of what needs you and the agents at work, a board you drag by pointer, touch or keyboard, a dashboard per repository, specs an agent checks criterion by criterion, a knowledge map of specs, tasks, decisions and code, and analytics of when agents run and what they cost.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["Running coding agents across several repositories", "A team's engineering home: queue, review and CI in one place", "Spec-first work where agents are checked against acceptance criteria", "A starting point for an internal developer portal"],
  examples: [
    {
      title: "Coding Workspace",
      controls: [],
      registry: ["template-coding-workspace"],
    },
  ],
  registry: ["template-coding-workspace"],
  props: [
    {
      rows: [
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: fills its parent and the main column scrolls." },
        { name: "defaultView", type: "\"overview\" | \"board\" | \"repo\" | \"specs\" | \"graph\" | \"analytics\"", default: "\"overview\"", description: "The screen it opens on." },
        { name: "tasks", type: "Task[]", default: "Marlow's tasks", description: "The task list every screen derives from: id, repo, title, status, priority, assignee, acceptance criteria, spec and, for running agent work, when it started, what it cost and what it is waiting for." },
        { name: "onTasksChange", type: "(tasks: Task[]) => void", description: "Every change to the list, with the new list: a drop on the board, a merge or a stop from the overview, a criterion ticked by hand or by a check run, and Undo." },
        { name: "embedded", type: "boolean", default: "false", description: "For a page shown inside another page: no second main or aside landmark." },
        { name: "labelPrefix", type: "string", description: "Prefixes the shell's landmark names and the screens' region names so several workspaces on one page stay unique." },
        { name: "Data", type: "coding-workspace-data.ts", description: "REPOS (with CI state, coverage and typical run length), ACTORS (people and agents with their model), TASKS, SPECS (sections, the task whose criteria they hold, the check command and any criterion that fails with what the test printed), the knowledge map's NODES and EDGES, and the history behind the charts. A fictional team; replace it with yours." },
      ],
    },
  ],
  handles: [
    "Puts every screen in the App Shell's sidebar with live counts (open tasks, what needs you, open tasks per repository) and a breadcrumb that follows the screen. When a screen change takes away what had the focus, the focus lands on the new screen's title.",
    "Overview: three figures for today, a Needs you list where an agent's permission ask is allowed or stopped and finished agent work is merged or sent back (the next row takes the focus), each open agent run with its clock (ticking only while it is on screen and the tab is visible), its spend and its criteria, and a table of every repository's queue, running work, review, merges and CI.",
    "Board: the Kanban Board block over all tasks, filtered by repository, grouped by status or by owner, with running cards breathing and waiting ones marked Needs you. A drop or a keyboard move changes the task for every screen and offers Undo; Add task files a new one in the column.",
    "Repository: open work, the median time to merge and how CI on main has gone; where the hours of the last eight merges went (queued, running, in review) as stacked bars; the last 30 CI runs as a strip, coloured by result and as tall as they were long, with test coverage; and the open work grouped by status.",
    "Specs: the spec as a document (why, behaviour, out of scope) with its task's acceptance criteria. Run check replays an agent in the Agent CLI that runs one test per criterion; verdicts appear beside each criterion as the run reaches them and are written onto the task at the end. One criterion in the demo fails honestly and stays open.",
    "Knowledge map: specs, tasks, decisions and modules placed on a map with their links (constraints dashed). Picking an item lights its links and opens the inspector with its summary, live status, its links grouped by how they read (implements, constrained by, touches, needed by) and a way to the spec or task. Arrow keys move to the nearest item in that direction, Home and End to the first and last, Escape clears; search dims what does not match and Enter picks the first match; the legend hides a kind.",
    "Analytics: tasks merged per week by repository as stacked bars (this week counts merges made on the page), each agent's hours, merges and cost per merged task, and agent runs by weekday and three-hour slot for a week, a month or a quarter (the Heatmap Card).",
    "A task sheet from every screen: status and owner (changes flow everywhere), priority, the agent's waiting ask, acceptance criteria as checkboxes and its spec.",
  ],
  states: [
    { state: "Agent at work", moves: "Its clock ticks every second; it pauses offscreen and in a hidden tab, and stops while the agent waits for you", timing: "1 s steps" },
    { state: "Check run", moves: "The terminal replays the agent's test runs and each criterion turns Passes or Fails as its run ends", timing: "about 6 to 9 s" },
    { state: "Item picked on the map", moves: "Its links darken and thicken, unrelated items fade", timing: "180 ms" },
    { state: "Nothing needs you", moves: "The Needs you list says All clear", timing: "none" },
    { state: "Reduced motion", moves: "Check runs show their end at once with every verdict; charts and the map change without easing", timing: "none" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "Sidebar with the screens and repositories, breadcrumb, mobile sheet." },
    { slug: "kanban-board", title: "Kanban Board", note: "The Board screen, with keyboard moves and owner swimlanes." },
    { slug: "agent-cli", title: "Agent CLI", note: "The spec check run, replayed from a script built from the criteria." },
    { slug: "heatmap-card", title: "Heatmap Card", note: "When agents run, by weekday and time of day." },
  ],
  notes: [
    {
      title: "One list, every screen",
      paragraphs: [
        "The template keeps the tasks in one state and every screen derives from it, so merging from the overview empties the review column, a drop on the board moves the repository's counts, and a check run ticks the criteria on the board card. Pass tasks and onTasksChange to keep the list in your store.",
      ],
    },
    {
      title: "Focus targets",
      paragraphs: [
        "A Needs you row that is acted on hands the focus to the next row's first button, or to the list's heading when it was the last. Closing the map's inspector returns to the item it showed. A screen change from a sheet or a row lands on the new screen's title.",
      ],
    },
  ],
  whenToUse: ["A team that runs coding agents on real repositories and needs one place to see what they do, review it and keep them to a spec."],
  whenNotToUse: [
    "Projects and milestones for a product team without agents: use [Projects App](/docs/template-projects-app).",
    "A business's AI workspace with customers and invoices: use [AI Workspace](/docs/template-ai-workspace).",
  ],
};

export default meta;
