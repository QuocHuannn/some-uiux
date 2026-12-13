import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-casebook-landing",
  title: "Analyst Archive Landing",
  description: "A paper-and-ink landing page for an analyst agent that keeps the record, light or dark. An open dossier answers why a metric moved with three exhibits and a rollback waiting for your signature; the evidence vault replays the investigation over a dotted warehouse chart; every citation in the filed answer opens the query behind it; a signature policy reads itself back; and the price is a monthly statement for the cases you file.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A launch page for an analytics or data agent",
    "Showing an agent's evidence: queries, flag history and results",
    "A human sign-off before an agent changes production",
    "Per-case or usage pricing with add-ons",
    "A brand-swappable template in light and dark",
  ],
  examples: [
    {
      title: "Analyst Archive Landing",
      controls: [],
      registry: ["template-casebook-landing"],
    },
  ],
  registry: ["template-casebook-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page. The evidence vault stays ink and the closing band stays red in both." },
        { name: "brand", type: "string", default: "\"Docket\"", description: "Name in the header, the dossier copy and the footer." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "casebook-landing.tsx", description: "Every word, the three sample cases (question, exhibits, the request to sign, the steps, the chart, the tool calls with their arguments and results, the outcomes and the filed answer), the policy actions and the add-ons, at the top of the file." },
        { name: "statementFor, readback, matchCase, ditherRows", type: "casebook-landing-utils.ts", description: "The monthly statement for a number of cases and add-ons, the policy read back as sentences, the case a typed question matches, and the pixel rows of a frayed band edge." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: header, the open dossier, a marquee of teams, the evidence vault with recorded outcomes, the filed answer and its exhibits, the signature policy, the ledger and a red closing band with the footer.",
    "Keeps one case open across the page: picking an archival case (or asking a question that matches one) reopens the dossier, the vault, the outcomes and the filed answer on it.",
    "Shares one signature: Approve on the dossier, Approve in the vault's third step, or the slide-to-commit control all sign the same request, and the badge, the vault status and the closing line follow.",
    "Opens any exhibit from its citation in the answer: the tool call unfolds with its arguments and result as JSON, each with Copy.",
    "Reads the policy back in plain sentences as you set each action to On its own, Ask first or Never, and counts what asks first.",
    "Prices a month from a cases slider and add-on switches as statement lines that add up to the total.",
  ],
  states: [
    { state: "First render", moves: "The dossier, chart and statement are drawn and nothing plays", timing: "none" },
    { state: "Pick a case or a step", moves: "The dossier and the vault panel rise in; the dotted bars grow from the baseline", timing: "280ms ease-out, bars 520ms" },
    { state: "Click a citation", moves: "The exhibit unfolds and scrolls into view", timing: "short, ease-out" },
    { state: "Change the cases or add-ons", moves: "The total rolls like an odometer", timing: "travel tier" },
    { state: "Reduced motion or ?still=1", moves: "Every change is instant and the scan pulse stops", timing: "0ms" },
  ],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it. The rollback waiting for your signature." },
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. Each action's On its own / Ask first / Never." },
    { slug: "slider", title: "Slider", note: "Installed with it. Cases filed a month." },
    { slug: "marquee", title: "Marquee", note: "Installed with it. The teams that trust it, with a Pause button." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for an analyst or data agent whose selling point is that every number it reports can be traced to the query behind it.",
    "A page that has to show a human signing off before an agent changes production, with the policy for what it may do alone.",
  ],
  whenNotToUse: [
    "A product analytics dashboard page with charts as the hero: use [Analytics Landing](/docs/template-analytics-landing).",
    "A meeting or notes agent: use [Meeting Notes Landing](/docs/template-meeting-notes-landing).",
  ],
};

export default meta;
