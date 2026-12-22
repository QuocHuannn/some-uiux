import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "route-compare",
  title: "Route Compare",
  description:
    "Choose how work is split between models, carriers, payment providers or regions by looking at the split. One stream divides into branches as wide as their share; switch to another strategy and it divides again while the cost rolls and says how much more or less that is than the one in use. Then put it to use.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Model routing: a cheap, a balanced and a careful setting", "Shipping: which carrier takes how many parcels, and what one costs", "Payments or traffic split between providers and regions"],
  examples: [
    { title: "Route Compare", controls: [], registry: ["route-compare"] },
    { title: "Carriers for a parcel desk", controls: [], registry: ["route-compare"] },
  ],
  registry: ["route-compare"],
  props: [
    {
      rows: [
        { name: "targets", type: "{ id, label, detail?, color? }[]", default: "required", description: "Where work can go, top to bottom. Two to six read best." },
        { name: "strategies", type: "{ id, label, shares, cost, description?, facts? }[]", default: "required", description: "shares are parts by target id and need not add up to 100. facts are other figures to compare, such as speed." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (id) => void", default: "- / the one in use / -", description: "The strategy on show." },
        { name: "current", type: "string", description: "The strategy in use. Costs are compared with it." },
        { name: "onApply", type: "(id) => void | Promise<void>", description: "Adds the button that puts the strategy on show to use. Hand in the new current when it is done; a thrown error's message is shown." },
        { name: "title / source / costLabel", type: "string", default: '"Routing" / "Requests" / "per 1,000 requests"', description: "Heading, what flows in, and the words after the cost." },
        { name: "formatCost", type: "(cost) => string", default: "US dollars", description: "The cost as text." },
        { name: "labels", type: "Partial<RouteCompareLabels>", default: "English", description: "Every other word for another language: the comparison, the button, what is announced." },
        { name: "className", type: "string", description: "Classes for the card." },
      ],
    },
  ],
  handles: [
    "Rounds shares so the percentages always add up to 100. A share too small to round to 1 reads <1% and keeps a thin branch.",
    "Compares with the strategy in use as a percentage, or as an amount when that one is free.",
    "Keeps a target that gets nothing in its place, as a dashed line and 0%.",
    "Turns the branches smoothly when the switch moves again halfway.",
    "Stops the beads along the branches off screen and with reduced motion.",
  ],
  states: [
    { state: "Another strategy", moves: "Branches widen and narrow, percentages count, the cost rolls", timing: "spring, about 450ms" },
    { state: "At rest", moves: "Beads run along every branch that carries something", timing: "loop, on screen only" },
    { state: "Putting it to use", moves: "The button works; the switch waits", timing: "as long as it takes" },
    { state: "Reduced motion", moves: "The new split at once, no beads", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-router", title: "Model Router", note: "The rules behind a strategy, with fallbacks and a test request." },
    { slug: "llm-cost-calculator", title: "LLM Cost Calculator", note: "One workload priced on every model." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The strategies are a radio group; arrow keys move between them. The diagram is decoration: every share is in the list beside it and the difference in cost is written out. The button keeps the focus after the strategy is in use, and the change is announced.",
      ],
    },
  ],
  whenToUse: ["A few ready-made ways to split the same work.", "The cost of a choice should be seen before it is made."],
  whenNotToUse: ["Flows through several stages: use [Sankey Chart](/docs/sankey-chart).", "Editing the rules themselves: use [Model Router](/docs/model-router)."],
};

export default meta;
