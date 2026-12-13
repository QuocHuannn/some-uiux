import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-support-ops",
  title: "Support Ops",
  description:
    "A support desk where AI agents and people share one queue, on the App Shell. The queue page has KPIs for open tickets, AI resolution, first response and volume, status tabs and a table with bulk actions; a ticket opens in a drawer where you read the agent's summary and the conversation, take the ticket over, hand it back, reply or resolve it. An agents page compares resolution rates, and a retention page shows cohorts by first ticket.",
  section: "Templates",
  category: "AI apps",
  usedFor: ["Support desks with AI agents on the first line", "Contact centre dashboards", "Agent performance reviews", "Retention reporting for support", "Back offices where people supervise agents"],
  examples: [{ title: "Support Ops", controls: [], registry: ["template-support-ops"] }],
  registry: ["template-support-ops"],
  props: [
    {
      rows: [
        { name: "tickets", type: "Ticket[]", default: "a fictional queue", description: "Each ticket with its customer, channel, priority, status, handler (agent or person), age and SLA in minutes, the agent's summary and confidence, and the conversation." },
        { name: "defaultPage", type: "\"queue\" | \"agents\" | \"retention\"", default: "\"queue\"", description: "The page it opens on." },
        { name: "onTicketChange", type: "(id, patch) => void", description: "Writes a change of handler, status or priority to your backend. The template keeps its own copy either way." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: it fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For an app inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "support-ops-data.ts", description: "HANDLERS, STATS, VOLUME, COHORTS and CURVE for a made-up support team. Replace them with yours." },
      ],
    },
  ],
  handles: [
    "Shows open tickets split by AI handling, with a person and escalated, the share agents resolve on their own, first response for agents and people with the SLA breaches, and tickets per hour against yesterday.",
    "Lists the queue by status tab with counts, sorted by the SLA left, with search, column choice, density, paging and bulk Assign to me, Hand to agent and Resolve.",
    "Opens a ticket in a drawer: status, priority, SLA, the agent's summary and how sure it is, the conversation with agent replies marked AI, and handler and priority you can change.",
    "Takes a ticket over from an agent (a reply does it too), hands it back to an agent, resolves and reopens it, each with a note in the conversation and a toast.",
    "Creates a ticket from a sheet with validation, and lets an agent try it first.",
    "Compares agents and people by tickets, resolution, handle time, satisfaction and hand-offs, and pauses an agent so it takes no new tickets.",
    "Shows retention cohorts as percent or customers, a cohort in detail, and retention for customers whose first ticket an agent resolved against a person.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the queue paints as it is", timing: "none" },
    { state: "Open a ticket", moves: "The drawer slides in from the right", timing: "280ms, ease out" },
    { state: "Change a ticket", moves: "The row, the tab counts and the KPIs update at once; a toast confirms", timing: "none" },
    { state: "Reduced motion", moves: "The drawer and sheets fade instead of sliding", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "Sidebar, topbar and breadcrumb." },
    { slug: "data-table", title: "Data Table", note: "The queue and the agents table." },
    { slug: "chart", title: "Chart", note: "Volume, resolution and retention." },
    { slug: "sheet", title: "Sheet", note: "The ticket drawer and New ticket." },
    { slug: "progress", title: "Progress", note: "Open tickets by status." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A ticket's subject is a button, so the drawer opens from the keyboard as well as from a click on the row. Statuses are words with a dot, priorities a dot with a word, so nothing relies on colour alone.",
        "The cohort table is a real table with row and column headers; its cells keep the text colour and shade only the background.",
      ],
    },
  ],
  whenToUse: ["A support desk where agents answer first and people supervise, take over and handle what agents cannot.", "A dashboard to judge how much of the load agents carry and whether customers stay."],
  whenNotToUse: ["A single inbox to read and reply to mail: use [Mail](/docs/template-mail).", "Monitoring agent runs rather than customer tickets: use [Agent Ops](/docs/template-agent-ops)."],
};

export default meta;
