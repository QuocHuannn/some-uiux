import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "category-budget",
  title: "Category Budget",
  description: "A month's budget by category. A donut shows where the money went; the total sits against the limit with how far ahead of an even pace it is. Each category has spent, left or over, and a bar with a marker at today's pace, so 71% on day 18 of 31 reads as a warning before it is a problem. Tap a row for a sheet that sets the limit, the alert threshold and rollover.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Monthly budgets by category",
    "Spending against today's pace",
    "Setting a category's limit"
  ],
  examples: [
    {
      title: "Category Budget",
      controls: [
        "Reset"
      ],
      registry: [
        "category-budget"
      ],
    }
  ],
  registry: [
    "category-budget"
  ],
  props: [
    {
      rows: [
        {
          name: "lines",
          type: "BudgetLine[]",
          description: "category, spent and limit, plus alertAt (0 to 1, default 0.8) and rollover (the amount carried into next month)."
        },
        {
          name: "day / days",
          type: "number / number",
          description: "Where the period is: the pace marker sits at day / days."
        },
        {
          name: "periodLabel",
          type: "string",
          description: "The period's name in the header, e.g. December."
        },
        {
          name: "categories",
          type: "ExpenseCategory[]",
          default: "six defaults",
          description: "id, label, color and icon (a glyph name or your own node). Shared by every expense block through expense-core."
        },
        {
          name: "history",
          type: "Record<string, number[]>",
          description: "Past totals by category, shown in the edit sheet as a guide."
        },
        {
          name: "onLimitChange",
          type: "(category, { limit, alertAt, rollover }) => void",
          description: "Makes the rows open the edit sheet. Without it the block is read-only. rollover is the amount to carry, 0 when the switch is off."
        },
        {
          name: "step",
          type: "number",
          default: "50",
          description: "Step of the - and + buttons."
        },
        {
          name: "rolloverShare",
          type: "number",
          default: "0.2",
          description: "How much rollover carries, as a share of the limit."
        },
        {
          name: "editing / defaultEditing / onEditingChange",
          type: "string | null / string | null / (category) => void",
          default: "- / null / -",
          description: "The category whose limit sheet is open, controlled or not: a link straight to one limit."
        },
        {
          name: "currency / locale",
          type: "string / string",
          default: "\"USD\" / en-US",
          description: "How amounts are written."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "\"Budgets\"",
          description: "The heading, also the section's name for screen readers when it is a string."
        }
      ]
    }
  ],
  handles: [
    "Draws a donut of where the money went, with the share of the whole limit spent in its middle.",
    "Writes the total against the limit and how far over or under an even pace it is today.",
    "Turns a bar amber when its category runs ahead of pace and red once it is over, with a marker at today's pace on every bar.",
    "Says the day a category runs out at its current rate, when that is before the period ends.",
    "Opens a sheet per category with a stepper, quick amounts, the alert share and a rollover switch; Save hands the change back.",
    "Counts the totals up when a limit or a spent amount changes, and keeps still under reduced motion."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A month's spending against a limit for each category, with today's pace so overspending shows before the month ends.",
    "Setting a limit, an alert threshold and rollover from the same screen."
  ],
  whenNotToUse: [
    "One limit or quota on a single meter: use [Usage Meter](/docs/usage-meter).",
    "Spend on AI agents and models: use [Spend Overview](/docs/template-spend-overview)."
  ]
};

export default meta;
