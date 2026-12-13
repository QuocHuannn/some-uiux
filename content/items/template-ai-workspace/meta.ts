import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-ai-workspace",
  title: "AI Workspace",
  description: "All five AI workspace screens together, on one dataset and one shell: agent home and chat, workspace overview, revenue dashboard, customers with leads and records, and invoices, with working sidebar links between them and Quick chat on every screen.",
  section: "Templates",
  category: "AI apps",
  usedFor: ["A whole AI workspace at once", "Linked app screens on one shell", "Starter to split into routes", "Agents beside the money and the customers"],
  examples: [{ title: "AI Workspace", controls: [], registry: ["template-ai-workspace"] }],
  registry: ["template-ai-workspace"],
  props: [
    {
      rows: [
        { name: "screen / defaultScreen", type: "{ screen, view?, id? }", default: "{ screen: \"agents\", view: \"home\" }", description: "The screen shown (controlled) or the one to open on: agents (home or chat), workspace, dashboard, customers (customers, leads or record with a customer id) or invoices." },
        { name: "onScreenChange", type: "(route) => void", description: "A sidebar row, a tab, a table row or a source link was followed. Turn it into your router call." },
        { name: "defaultQuickOpen", type: "boolean", default: "false", description: "Opens with Quick chat showing." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "ai-workspace-data", description: "Larchmere Supply Co., a made-up company: people, four agents, customers, contracts, leads, invoices and workspaces, dated to November 21, 2026. Replace it with your own queries." },
      ],
    },
  ],
  handles: [
    "Installs agent home, workspace overview, revenue dashboard, customers and invoices in one go.",
    "Switches screens in state, so the sidebar links work without a router; screen and onScreenChange drive it from yours.",
    "Marks every module as a link, as each template does on its own when its screens are installed.",
    "Shares one made-up company, so a customer in the chat is the same row in Customers and on its invoices.",
    "Puts Quick chat in every topbar with the screen's context and the agent for that screen.",
  ],
  states: [
    { state: "First render", moves: "The agent home; nothing moves", timing: "none" },
    { state: "Follow a link", moves: "The other screen shows in the same shell", timing: "none" },
    { state: "Quick chat", moves: "A sheet slides in from the right", timing: "the sheet's own" },
  ],
  worksWith: [
    { slug: "template-agent-home", title: "Agent Home", note: "The start screen." },
    { slug: "template-workspace-overview", title: "Workspace Overview", note: "One engagement with a customer." },
    { slug: "template-revenue-dashboard", title: "Revenue Dashboard", note: "The money screen." },
    { slug: "template-customers", title: "Customers", note: "Companies, leads and records." },
    { slug: "template-invoices", title: "Invoices", note: "The ledger." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: ["The five screens share one landmark structure, so moving between them keeps the sidebar and topbar in place. Quick chat opens a dialog sheet named after the agent, with the screen's context as its description."],
    },
  ],
  whenToUse: ["A whole AI workspace at once: agent home, workspace, dashboard, customers and invoices, linked.", "A starting point you split into routes, one template per page."],
  whenNotToUse: ["One screen on its own: install that template; it brings the shared data and shell with it."],
};

export default meta;
