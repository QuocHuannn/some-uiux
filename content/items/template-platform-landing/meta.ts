import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-platform-landing",
  title: "Platform Landing",
  description: "A framed landing page for a production agent platform, light or dark, where one run walks the whole page. Pick an agent and deploy it, or deploy with a failing eval and approve the agent's fix; the run's trace, the refund waiting on a person and its cost sit beside it. Below: versions, schedules and canaries, a trace with request logs and cited sources, a policy editor with a daily cap, a board of agents and people, customers, a runs-a-month price and a closing that ends the way you decided.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "An agent runtime, ops or observability platform page",
    "A hero you can operate: a deploy that plays, fails an eval and takes a fix",
    "One approval that moves the trace, the board and the closing wherever it is decided",
    "Usage pricing by runs a month with add-ons",
    "A brand-swappable template in light and dark",
  ],
  examples: [{ title: "Platform Landing", controls: [], registry: ["template-platform-landing"] }],
  registry: ["template-platform-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page; light or dark keeps one. The orange warms in dark and the guardrails band turns to umber." },
        { name: "brand", type: "string", default: "\"Slipway\"", description: "Name in the header, the hero copy, the footer and the copyright." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "platform-landing.tsx", description: "The nav, the hero copy, the three agents in the picker and the three closings (waiting, approved, denied), at the top of the file." },
        { name: "runEvents, decisionEvents, deployAt, requestLogs, monthFor", type: "platform-landing-utils.ts", description: "The run every section reads (actors, calls, tasks and the one approval), what a decision adds to it, the scripted deploy on a virtual clock, each agent's request logs and the price of a month of runs." },
        { name: "Runs, Observability, Guardrails, Workspace, Customers, Pricing", type: "platform-landing-sections.tsx", description: "The sections under the hero, each with its own demo data at the top of its block." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one framed column: hero with the deploy, trace, approval and cost; Runs; Observability; Guardrails; Workspace; Customers; Pricing; a closing and Footer Bento.",
    "Keeps one agent run for the page: the hero approval, the guardrails approval, the card on the board and the person's card are the same request, so a decision anywhere ends the trace, moves the board and the graph and rewrites the closing.",
    "Plays a five-step deploy on a virtual clock; with a failing eval the evals stop below the bar, the agent proposes a fix and approving it resumes the deploy, while the v14 bar in Runs drops.",
    "Ties the daily cap in Guardrails to the runs a day in Pricing, and the policy editor to the Scopes, not keys list.",
    "Reads a fixed clock everywhere, so the server and the browser render the same page and nothing ticks on first render.",
  ],
  states: [
    { state: "First render", moves: "The deploy waits mid-way with two steps done, the refund waits on a person and nothing plays", timing: "none" },
    { state: "Deploy", moves: "The steps run one after another and fold into the stack", timing: "about 7.7s, virtual clock" },
    { state: "With a failing eval", moves: "The eval step fails and shows the agent's fix; Approve resumes the deploy", timing: "follows the deploy" },
    { state: "Approve or Deny", moves: "The request resolves everywhere, the refund call joins the trace and the board card moves to Done", timing: "short, ease-out" },
    { state: "Reduced motion or ?still=1", moves: "A deploy lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "deploy-run", title: "Deploy Run", note: "Installed with it. The hero deploy and the closing." },
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "Installed with it. The run's calls in the hero and Observability." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it. The refund that waits on a person." },
    { slug: "cost-meter", title: "Cost Meter", note: "Installed with it. The run's cost and the daily budget." },
    { slug: "agent-checkpoints", title: "Agent Checkpoints", note: "Installed with it. Versions to compare or restore." },
    { slug: "request-logs", title: "Request Logs", note: "Installed with it. The agent's last hour of requests." },
    { slug: "citations", title: "Citations", note: "Installed with it. What the agent read before it acted." },
    { slug: "agent-policy", title: "Agent Policy", note: "Installed with it. Rules, caps and the case tester." },
    { slug: "agent-board", title: "Agent Board", note: "Installed with it. The morning queue of agents and people." },
    { slug: "agent-graph", title: "Agent Graph", note: "Installed with it. Who called whom." },
    { slug: "agent-memory", title: "Agent Memory", note: "Installed with it. Memory you can correct." },
    { slug: "footer-bento", title: "Footer Bento", note: "Installed with it. The closing footer." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for an agent platform that shows the product working end to end on one run, instead of a feature grid.",
    "A page where one human decision should visibly ripple through every part of the product.",
  ],
  whenNotToUse: [
    "A single-purpose agent access or API key product: use [Agent Badge Landing](/docs/template-agent-badge-landing).",
    "A marketing site for a creator or launch network: use [Signalpost Landing](/docs/template-signalpost-landing).",
  ],
};

export default meta;
