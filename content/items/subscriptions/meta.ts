import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "subscriptions",
  title: "Subscriptions",
  description: "Recurring charges found in the spending: the monthly total, a strip of the next seven days with what is due, and each plan with its next date, the trend of its price and a cue when something is off (unused for 60 days, a new tool, a price rise, a yearly renewal coming). Tap a plan for a sheet with what cancelling saves, a reminder and Keep or Cancel.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Recurring charges in a spending app",
    "Plans nobody uses",
    "Price rises and renewals"
  ],
  examples: [
    {
      title: "Subscriptions",
      controls: [],
      registry: [
        "subscriptions"
      ],
    }
  ],
  registry: [
    "subscriptions"
  ],
  props: [
    {
      rows: [
        {
          name: "subscriptions",
          type: "Subscription[]",
          description: "id, name, category, amount, cadence (monthly, yearly, weekly) and next, plus account, history, lastUsed and isNew."
        },
        {
          name: "today",
          type: "string",
          description: "YYYY-MM-DD. The week strip starts the day after."
        },
        {
          name: "reminders / defaultReminders / onRemindersChange",
          type: "string[]",
          default: "[]",
          description: "Ids with a reminder on."
        },
        {
          name: "onKeep",
          type: "(s) => void",
          description: "Keep in the sheet."
        },
        {
          name: "onCancel",
          type: "(s) => void",
          description: "Shows Cancel it. You cancel with the merchant; the block reports the choice."
        },
        {
          name: "remindDays",
          type: "number",
          default: "3",
          description: "Days before a charge the reminder fires, for its label."
        },
        {
          name: "unusedAfter",
          type: "number",
          default: "30",
          description: "Days without use that count as unused."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "string | null / string | null / (id) => void",
          default: "- / null / -",
          description: "The subscription whose sheet is open, by id, controlled or not: a link straight to one plan."
        },
        {
          name: "categories / currency / locale",
          type: "ExpenseCategory[] / string / string",
          default: "six defaults / \"USD\" / en-US",
          description: "As in the other expense blocks."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "\"Subscriptions\"",
          description: "The heading, also the section's name for screen readers when it is a string."
        }
      ]
    }
  ],
  handles: [
    "Adds every plan up to a cost per month, with a yearly plan split over twelve and a weekly one scaled to a month.",
    "Shows the next seven days with a dot under each day that has a charge, and names what is due and what it costs.",
    "Gives a row one cue at most: unused for N days, a price up at least 5%, new, or a yearly renewal within 30 days.",
    "Opens a sheet per plan with what cancelling saves a year or what the price rise costs, the past charges and a reminder switch.",
    "Reports Keep and Cancel it to you and leaves the cancelling itself to the merchant."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Recurring charges found in a card feed: what is due this week, what went up, what nobody uses.",
    "A Keep or Cancel decision with a reminder before the next charge."
  ],
  whenNotToUse: [
    "Your own product's plan and billing page: use [Settings](/docs/settings-layout).",
    "Every transaction: use [Transactions List](/docs/transactions-list)."
  ]
};

export default meta;
