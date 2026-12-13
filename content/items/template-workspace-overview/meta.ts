import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-workspace-overview",
  title: "Workspace Overview",
  description: "A quiet overview of one engagement with a customer on the App Shell: the apps and services it runs with live status and this month's cost, what needs a person with one action each, the month's budget with a projection, and the customer's facts and team in a rail.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["Customer engagement status page", "Account lead's morning check", "Apps and services with live state", "Budget with a projection", "Part of the AI Workspace suite"],
  examples: [{ title: "Workspace Overview", controls: [], registry: ["template-workspace-overview"] }],
  registry: ["template-workspace-overview"],
  props: [
    {
      rows: [
        { name: "defaultWorkspace", type: "string", default: "the first", description: "The workspace to open on; the tabs switch between the workspaces in the dataset." },
        { name: "onAction", type: "({ workspace, action }) => void", description: "Every button: open:<app>, reconnect, view-run, resend, raise-cap, message:<person>, share, add-app, edit-budget, invite." },
        { name: "installed", type: "Screen[]", default: "[\"workspace\"]", description: "Screens that exist in your app. The other sidebar rows are dimmed and marked not installed." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "ai-workspace-data", description: "Larchmere Supply Co., a made-up company, dated to November 21, 2026. WORKSPACES holds the apps, what needs attention, the budget and the team. Every suite template reads it." },
      ],
    },
  ],
  handles: [
    "Lays out one workspace on the App Shell, with tabs that switch between the workspaces in the shared dataset.",
    "Lists the apps and services with an owner, a live state (running, a sync with progress, a warning) and this month's cost.",
    "Puts what needs a person in one list, each with one action and a link to message the owner; a handled row leaves the list.",
    "Shows the month's budget as a two-part bar with the projection and whether it is on track; over budget turns the line amber.",
    "Keeps the customer's facts and the team in a rail on the right, below the content on a phone.",
    "Opens Quick chat with the finance agent from Ask, with the workspace's spend as context.",
  ],
  states: [
    { state: "First render", moves: "Everything at its value; nothing moves", timing: "none" },
    { state: "Switch workspace", moves: "The page shows the other engagement", timing: "none" },
    { state: "Over budget", moves: "The line under the total turns amber and says so", timing: "none" },
    { state: "Quick chat", moves: "A sheet slides in from the right", timing: "the sheet's own" },
  ],
  worksWith: [
    { slug: "page-header", title: "Page Header", note: "A drop-in upgrade for the title, status and actions." },
    { slug: "progress", title: "Progress", note: "The sync bar." },
    { slug: "template-ai-workspace", title: "AI Workspace", note: "All five screens together, linked." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each section is named by its heading. A syncing app's bar is a named progressbar; a status is a badge with words, not only a colour. The budget bar has a name and a legend with the amounts as text.",
      ],
    },
  ],
  whenToUse: ["One engagement with a customer: the apps it runs, what is stuck and the month's budget.", "A calm status page an account lead checks every morning, with one action per problem."],
  whenNotToUse: ["The money across every customer: use [Revenue Dashboard](/docs/template-revenue-dashboard)."],
};

export default meta;
