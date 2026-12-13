import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-act-on-a-budget-alert",
  title: "Act on a budget alert flow",
  description: "See that a budget will run out early, open that category, and set a new limit in two taps. Steps: Insight, Category, New limit.",
  section: "Flows",
  category: "Money flows",
  usedFor: ["Turn an agent's alert into an action", "Open the category behind an insight", "Raise or lower a monthly limit", "Set the alert threshold and rollover", "Ask about spending with cited charges"],
  examples: [
    { title: "Insight", controls: ["Restart"], registry: ["flow-act-on-a-budget-alert"] },
    { title: "Category", controls: ["Restart"], registry: ["flow-act-on-a-budget-alert"] },
    { title: "New limit", controls: ["Restart"], registry: ["flow-act-on-a-budget-alert"] },
  ],
  registry: ["flow-act-on-a-budget-alert", "spend-insights", "category-budget"],
  props: [
    {
      title: "ActOnABudgetAlertFlow",
      rows: [
        { name: "insights", type: "Insight[]", description: "What the agent noticed, as cards: numbers, the charges behind it and actions." },
        { name: "categoryFor", type: "(insight) => string | null | undefined", description: "The category an insight is about. Its main action opens that category; return nothing for one that opens none." },
        { name: "onAction", type: "(insight, action) => void", description: "Every action press, including the one that opens the category. \"dismiss\" also hides the card." },
        { name: "ask", type: "(question, signal) => Promise<AskAnswer>", description: "Answers about the spending with numbered sources. Stop when the signal aborts. Without it there is no Ask." },
        { name: "suggestions", type: "string[]", description: "Questions offered as chips under Ask." },
        { name: "today", type: "string", description: "YYYY-MM-DD, for the dates in the evidence." },
        { name: "lines", type: "BudgetLine[]", description: "The month's budget by category: spent, limit, alert share and rollover." },
        { name: "day / days", type: "number", description: "Day of the period, from 1, and days in it, for the pace marker and run-out day." },
        { name: "periodLabel", type: "string", description: "\"December\", under the budget's title." },
        { name: "history", type: "Record<string, number[]>", description: "Past totals per category, oldest first, shown in the limit sheet as a guide." },
        { name: "step", type: "number", default: "50", description: "Step of the stepper's - and +." },
        { name: "onLimitChange", type: "(category, { limit, alertAt, rollover }) => void", description: "Save a category's limit. The flow shows the new limit at once; put it in `lines`." },
        { name: "defaultCategory", type: "string", description: "The category open at first, for a link straight to it." },
        { name: "categories", type: "ExpenseCategory[]", default: "six defaults", description: "Names, colours and tiles of the categories." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "How money is written." },
        { name: "stage / defaultStage / onStageChange", type: "\"insights\" | \"category\" | \"limit\"", default: "\"insights\"", description: "Controlled or uncontrolled stage. \"limit\" is the category with its limit sheet open." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Insight", moves: "The agent's cards with their numbers: Travel runs out around Dec 26, with its budget bar. The alert's main action opens its category; Dismiss hides the card.", timing: "until an action is pressed" },
    { state: "Category", moves: "The month's budget with a line naming the category to change; the alert's row shows its run-out day. A tap on a row opens its limit; Back to insights returns.", timing: "until a row is tapped" },
    { state: "New limit", moves: "The limit sheet (bottom on a phone): stepper, quick amounts, alert share and rollover. Save limit closes it and the row and totals move to the new limit.", timing: "until Save or close" },
    { state: "Saved", moves: "The line reads the new limit and the row's left and run-out day follow it.", timing: "stays" },
    { state: "Empty", moves: "Every card dismissed: Insights reads Nothing needs a look, Ask still works.", timing: "until new insights" },
  ],
  worksWith: [
    { slug: "spend-insights", title: "Spend Insights", note: "The alert cards with their evidence, and Ask about your spending." },
    { slug: "category-budget", title: "Category Budget", note: "Spent against each limit, and the sheet that sets a new one." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-act-on-a-budget-alert.json`. The flow file is yours to edit; it only moves from the cards to the budget and keeps the limit it has shown.",
        "Return each insight's category from `categoryFor`: its main action then opens that category. Handle the other actions (a refund flag, a reminder) in `onAction`, connect `ask` to your spending model, and save the new limit from `onLimitChange`, then put it in `lines`.",
      ],
    },
  ],
  whenToUse: ["A finance or budgeting app where an agent watches spending and the person acts on what it found.", "Alerts should lead straight to the setting they are about, not to a settings page."],
  whenNotToUse: ["Only the budget, with no alerts: use [Category Budget](/docs/category-budget) on its own.", "An unused plan to stop: use the [Cancel an idle subscription flow](/docs/flow-cancel-an-idle-subscription)."],
};

export default meta;

export const flow: FlowSpec = {
  order: 3,
  domain: "money",
  blocks: ["spend-insights", "category-budget"],
  states: ["empty", "approval", "ready", "done"],
  phone: true,
  steps: [
    {
      id: "insight",
      label: "Insight",
      hint: "Travel runs out early",
      caption: "The agent's cards show what it noticed with the numbers behind it; the alert's main action opens its category.",
      state: "ready",
      data: ["insights", "ask?", "categoryFor"],
      callbacks: ["onAction(insight, action)"],
    },
    {
      id: "category",
      label: "Category",
      hint: "Spent against the limit",
      caption: "The month's budget by category, Travel's bar past today's pace and running out on day 26. Tap Travel to set its limit.",
      state: "ready",
      data: ["lines", "day", "days", "history?"],
      callbacks: [],
    },
    {
      id: "new-limit",
      label: "New limit",
      hint: "Stepper and quick amounts",
      caption: "The limit sheet steps by $50 or jumps to a quick amount, with the alert share and rollover; Save limit moves the row to the new limit.",
      state: "approval",
      data: ["step?"],
      callbacks: ["onLimitChange(category, { limit, alertAt, rollover })"],
    },
  ],
};
