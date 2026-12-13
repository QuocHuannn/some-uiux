import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spend-insights",
  title: "Spend Insights",
  description: "What an agent noticed in the spending, as cards: a budget that runs out a week early, a bill taken twice, a category up 18%. Each card has its numbers, the transactions behind it and one main action. Open one for a chart and the evidence. Ask about the spending in a composer docked to the side (a bar at the bottom on a phone); the answer cites the transactions it used, and each number lights its row.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [],
  examples: [
    {
      title: "Spend Insights",
      controls: [
        "Ask",
        "Reset"
      ],
      registry: [
        "spend-insights"
      ],
    }
  ],
  registry: [
    "spend-insights"
  ],
  props: [
    {
      rows: [
        {
          name: "insights",
          type: "Insight[]",
          description: "id, tone, kicker, title and body, plus meter, series (for the detail chart), evidence and actions."
        },
        {
          name: "onAction",
          type: "(insight, action) => void",
          description: "An action was pressed. The id \"dismiss\" also hides the card."
        },
        {
          name: "ask",
          type: "(question, signal) => Promise<AskAnswer>",
          description: "Answers from the transactions: text with [1], [2] markers and the sources they point at. Without it there is no Ask."
        },
        {
          name: "suggestions",
          type: "string[]",
          default: "[]",
          description: "Questions offered as chips."
        },
        {
          name: "defaultThread",
          type: "{ question, answer }[]",
          default: "[]",
          description: "A question already answered when the block opens."
        },
        {
          name: "today",
          type: "string",
          description: "YYYY-MM-DD, for the dates in the evidence."
        },
        {
          name: "categories / currency / locale",
          type: "-",
          default: "defaults",
          description: "As in the other expense blocks."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Cards with what an agent noticed in spending, each with the transactions behind it and one action.",
    "Asking questions about your own spending and getting answers that cite the charges."
  ],
  whenNotToUse: [
    "Answers grounded in web pages or documents: use [Grounded Answer](/docs/grounded-answer).",
    "A plain budget view: use [Category Budget](/docs/category-budget)."
  ]
};

export default meta;
