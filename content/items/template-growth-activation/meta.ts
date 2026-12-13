import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-growth-activation",
  title: "Growth Activation",
  description: "An activation page on the App Shell for a SaaS growth team: three KPI cards, activations per day as a dot grid, the steps from signup to first value with their drop-off, an AI note that explains why the number moved with sources and follow-up questions, and a cohort heatmap by signup week.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["Trial activation page", "Onboarding funnel review", "Metric review with an AI explanation", "Cohort analysis by signup week", "Growth team dashboard"],
  examples: [{ title: "Growth Activation", controls: [], registry: ["template-growth-activation"] }],
  registry: ["template-growth-activation"],
  props: [
    {
      rows: [
        { name: "onAsk", type: "(question, signal) => Promise<{ text, sources?, suggestions? }>", description: "Answers a follow-up question. Without it the scripted NOTES answer. Pass the signal to your request; Stop aborts it." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded", type: "boolean", default: "false", description: "For a page shown inside another page: no second main or aside landmark." },
        { name: "labelPrefix", type: "string", description: "Prefixes the shell's landmark names so several previews on one page stay unique." },
        { name: "className", type: "string", description: "On the outer box, for example a height with layout fill." },
        { name: "Data", type: "arrays in the file", description: "ACTIVATED_30, STEPS, COHORT, NAV, GROUPS and NOTES at the top of the file. NOTES holds the scripted answers." },
      ],
    },
  ],
  handles: [
    "Lays out a whole growth page on the App Shell: a sidebar grouped into Review, Onboarding and Audience with caps labels and counts, and a page header with a status.",
    "Shows three KPI cards: people activated in the last 30 days, the activation rate against its goal, and the median time to first value.",
    "Draws activations per day as a dot grid with the days since the flow change highlighted, and a cohort heatmap of each signup week by day since signup.",
    "Lists the steps from signup to first value with their count, share of signups and the people lost at each step, and marks the step with the largest drop.",
    "Explains why the number moved in an AI note with numbered sources; its follow-up questions get scripted answers that stream in, and Regenerate and Stop work. Wire onAsk to your own model.",
    "Keeps every number, name and answer as plain arrays at the top of the file for a fictional product.",
  ],
  states: [
    { state: "First render", moves: "The first answer is already there; nothing streams", timing: "none" },
    { state: "Follow-up question", moves: "The note thinks for a moment, then the answer streams word by word with its sources", timing: "~0.9s, then 42 words/s" },
    { state: "Stop", moves: "The answer stops where it is", timing: "none" },
    { state: "Reduced motion", moves: "The answer shows at once, with no word reveal", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ai-answer", title: "AI Answer", note: "The note with citations, follow-ups, copy and feedback." },
    { slug: "dither-heatmap", title: "Dither Heatmap", note: "The cohort grid: signup week by day since signup." },
    { slug: "funnel-chart", title: "Funnel Chart", note: "The steps from signup to first value." },
    { slug: "app-shell", title: "App Shell", note: "The frame: grouped sidebar with caps labels and counts." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each funnel step is a list item with a progress bar named by its step, count and share of signups. The AI note is an AI Answer: numbered citations open their source, follow-ups are buttons, and Stop shows while it thinks.",
        "The heatmap is a grid you move through with the arrow keys; a data table carries every value. The sidebar groups are named by their labels, which are only styled as caps.",
      ],
    },
  ],
  whenToUse: ["An activation page for a SaaS growth team: how many trials reached first value, where they stalled, and why the number moved.", "A metric review where an AI note explains a change with its sources and answers follow-up questions."],
  whenNotToUse: ["Product analytics across many events: use [Analytics Landing](/docs/template-analytics-landing) as a starting point or the analytics blocks."],
};

export default meta;
