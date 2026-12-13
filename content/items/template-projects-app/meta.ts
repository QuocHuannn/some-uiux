import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-projects-app",
  title: "Projects App",
  description:
    "A whole project tracker on the App Shell: eight live screens on one made-up company that builds software for libraries. A project page led by the morning standup and what the agents wait on you for, a milestone track that filters the tasks, a board, a list with filter operators, a task page that edits everything in place, a timeline with a date move behind approval, triage and the team.",
  section: "Templates",
  category: "Project apps",
  usedFor: ["Team project tracker", "Launch plan with milestones", "Issue triage with an agent", "Daily standup from the tasks", "Client project portal"],
  examples: [{ title: "Projects App", controls: [], registry: ["template-projects-app"] }],
  registry: ["template-projects-app"],
  props: [
    {
      rows: [
        {
          name: "defaultRoute / route",
          type: "{ screen, id?, q? }",
          default: '{ screen: "project", id: "lockers" }',
          description:
            'The screen to open on, or the screen shown (controlled). screen is home, project, board, list, timeline, task, triage or team; id is the project or the task; q is the List filter as text. A route in the address hash wins on load when history is "hash".',
        },
        { name: "onRouteChange", type: "(route) => void", description: "A link was followed: a sidebar row, a tab, a row, a search result or a citation. Turn it into your router call." },
        { name: "history", type: '"hash" | "none"', default: '"hash"', description: "hash keeps the route in location.hash (#/p/lockers/board, #/t/LKR-42) so Back and Forward work. none keeps it in state, for a preview on a page." },
        {
          name: "tasks / issues",
          type: "Task[] / NewIssue[]",
          default: "a made-up company",
          description: "The data every screen derives from: the tasks with their milestone, stage, owner, dates, dependencies and threads, and the new issues with the proposal of the triage agent.",
        },
        { name: "faces", type: "Record<string, string>", description: "Faces by person id. Without them avatars show initials. The demo faces are files of this site, not part of the template." },
        { name: "handlers.onCreateTask", type: "(task) => void | Promise", description: "New task, a quick add on the board, or an approved triage proposal." },
        { name: "handlers.onUpdateTask", type: "(id, patch) => void | Promise", description: "A field, a stage, an owner, a position or dates changed. Undo sends the old values back." },
        { name: "handlers.onComment", type: "(task, body) => void | Promise", description: "You posted a comment in a task thread." },
        { name: "handlers.onApproveDates", type: "(changes) => void | Promise", description: "The date move of the planner was approved: every task and milestone that moves, old and new dates." },
        {
          name: "handlers.onAsk / onStandup",
          type: "(question, project, signal) / (project, signal) => Promise<{ sentences, sources }>",
          default: "scripted from the data",
          description: "Ask the project and write the standup. A source whose url is a #/ route opens that screen. Pass the signal to your request.",
        },
        { name: "layout", type: '"page" | "fill"', default: '"page"', description: "page: the window scrolls and the sidebar and topbar stick. fill: fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
      ],
    },
  ],
  handles: [
    "Lays out a whole project tracker on the App Shell: Home, Triage with its count, Team, and every project in the sidebar with its open tasks, with Overview, Board, List and Timeline tabs on each project.",
    "Keeps one dataset for every screen, so a card moved on the Board is the same row in the List, the same bar on the Timeline and the same count on the project page and on Home.",
    "Puts the agents first on a project page: the morning standup cites the tasks it read, and the date move (ghost bars on the Timeline until you approve) and the new issues they triaged wait beside it.",
    "Filters the List with chips that carry operators (is, is not, has any, before, after) or with a query you type, kept in the address so a filtered list is a link.",
    "Edits a task in place: fields, rich text whose links open and whose task chips open that task, subtasks that tick and reorder, and a thread where the planner answers with sources.",
    "Leaves every write and every AI call to a handler you pass (create, update, comment, approve dates, ask, standup); without one a scripted stand-in runs, so it works as installed.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the screen paints as it is", timing: "none" },
    { state: "Open a task", moves: "The side sheet slides in from the right", timing: "280ms, ease out" },
    { state: "Drag a card or a row", moves: "The card follows the pointer, the others make room", timing: "180ms, ease out" },
    { state: "Agent writes", moves: "A thinking line, then the answer with its citations", timing: "120ms, ease out" },
    { state: "Approve", moves: "The prompt folds to one line and the dates, counts and milestone track update", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "The sidebar with every project, the topbar with search, Ask and New task." },
    { slug: "milestone-track", title: "Milestone Track", note: "The milestones that filter the task list." },
    { slug: "grounded-answer", title: "Grounded Answer", note: "The standup and Ask, with citations." },
    { slug: "kanban-board", title: "Kanban Board", note: "The Board." },
    { slug: "grouped-list", title: "Grouped List", note: "The task lists, with drag to reorder." },
    { slug: "filter-chips", title: "Filter Chips", note: "Filters with operators and a query string." },
    { slug: "gantt-timeline", title: "Gantt Timeline", note: "The Timeline and the proposed move." },
    { slug: "agent-inbox", title: "Agent Inbox", note: "Triage." },
  ],
  notes: [],
  whenToUse: [
    "A project tracker for a team of people and agents: a project page, a board, a list, a task page, a timeline, triage and the team on one dataset.",
    "A starting point where agents triage issues, write the standup and propose date moves that wait for your approval, each wired to your own endpoint.",
  ],
  whenNotToUse: ["Only a Gantt chart of work items: use [Project Work Items](/docs/template-project-work-items).", "Just the board: use [Kanban Board](/docs/kanban-board)."],
};

export default meta;
