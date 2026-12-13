import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "funnel-chart",
  title: "Funnel Chart",
  description: "The steps people or leads go through, first to last, as bars on one scale: how many reached each step, their share of the first step or of the step before, how many were lost, and the step with the largest drop marked in words.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["A signup or activation funnel", "The stages of a sales pipeline", "Where people leave a checkout", "How far new users get through onboarding"],
  examples: [
    { title: "Funnel Chart", controls: ["Note", "Share of first, Step before"], registry: ["funnel-chart"] },
    { title: "One line per step", controls: [], registry: ["funnel-chart"] },
  ],
  registry: ["funnel-chart"],
  props: [
    {
      rows: [
        { name: "stepsrequired", type: "{ label, n }[]", default: "required", description: "Each step and how many reached it, first to last. Labels are the keys, so keep them unique." },
        { name: "note", type: '"share" | "step"', default: '"share"', description: "share: the share of the first step, with the count lost under it. step: the share that moved on from the step before, the usual pipeline reading." },
        { name: "layout", type: '"stacked" | "row"', default: '"stacked"', description: "stacked: a step number, the label and numbers over the bar. row: label, bar and numbers on one line once the container is 420px wide, stacked below that." },
        { name: "highlightDrop", type: "boolean", default: "true", description: "Marks the step that loses the most with an amber bar and dropLabel. Only one step is marked, the first on a tie." },
        { name: "format", type: "(n) => string", default: "grouped digits", description: "Writes a count." },
        { name: "unit", type: "string", default: '"people"', description: "What a count is, used in each bar's name: leads, deals, sessions." },
        { name: "dropLabel", type: "ReactNode", default: '"Largest drop"', description: "The badge on the worst step." },
        { name: "funnelRows / conversion", type: "function", description: "The pure helpers behind it: each step with share, step rate, lost and worst; and the rate from the first step to the last." },
      ],
    },
  ],
  handles: [
    "Lists the steps first to last with how many reached each one, every bar scaled to the first step.",
    "Notes either the share of the first step and the count lost, or the share that moved on from the step before.",
    "Marks the step that loses the most in amber and says so in words, so it never depends on colour.",
    "Stacks the label and numbers over the bar in a narrow card, or puts label, bar and numbers on one line from 420px of container width.",
    "Formats counts your way and names each bar by its unit for screen readers.",
    "Works the numbers out in pure helpers you can reuse elsewhere: funnelRows and conversion.",
  ],
  states: [
    { state: "First render", moves: "The bars draw at their values; nothing moves", timing: "none" },
    { state: "Narrow card", moves: "The row layout stacks", timing: "none" },
    { state: "No drop", moves: "No step is marked", timing: "none" },
    { state: "No steps", moves: "A quiet \"No steps yet\" line", timing: "none" },
  ],
  worksWith: [
    { slug: "progress", title: "Progress", note: "Installed with it. Each bar." },
    { slug: "live-metrics", title: "Live Metrics", note: "The dashboard card around it." },
    { slug: "funnel-flow", title: "Funnel Flow", note: "A centred funnel with connectors, tooltips and an earlier period." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The steps are an ordered list. Each bar is a progressbar named by its step, count and share (\"Connected a data source: 2,710 people, 43.4% of the first step\"). The largest drop is written next to the step, not shown only in colour.",
      ],
    },
  ],
  whenToUse: [
    "Steps people or leads go through, with how many reached each and where the most were lost.",
    "A pipeline card on a dashboard with the share that moved on at each step.",
  ],
  whenNotToUse: [
    "One number over time: use [Chart](/docs/chart).",
    "Flows that branch or merge: use [Sankey Chart](/docs/sankey-chart).",
  ],
};

export default meta;
