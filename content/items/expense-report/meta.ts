import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "expense-report",
  title: "Expense Report",
  description: "A trip's expenses from both sides. The employee sees a policy check on every item, with the fix on the row: a reason for a dinner over the meal limit, a receipt for the taxi. The manager sees the policy agent's suggestion, returns single items, reads the comments and approves what is left through an approval prompt. On a phone the decision is a bar at the bottom and returning an item is a swipe.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [],
  examples: [
    {
      title: "Expense Report",
      controls: [
        "View",
        "Manager Employee",
        "Reset"
      ],
      registry: [
        "expense-report"
      ],
    }
  ],
  registry: [
    "expense-report"
  ],
  props: [
    {
      rows: [
        {
          name: "report",
          type: "ExpenseReportData",
          description: "title, period, employee, items, status (draft, submitted, approved, denied, paid) and comments."
        },
        {
          name: "view",
          type: "\"employee\" | \"manager\"",
          default: "\"employee\"",
          description: "Whose side it shows."
        },
        {
          name: "policy",
          type: "ReportPolicy",
          default: "$50 meals, receipts over $25",
          description: "mealLimit, mealCategory and receiptOver. policyFlags(item, policy) gives the same checks in your code."
        },
        {
          name: "onReason / onAttachReceipt",
          type: "(id, reason) / (id) => void",
          description: "Employee: the fixes on a flagged row."
        },
        {
          name: "onAddItem / onSubmit",
          type: "() => void / () => Promise",
          description: "Employee: Add expense and the sticky Submit. Submit stays off while a fix is missing."
        },
        {
          name: "suggestion",
          type: "PolicySuggestion",
          description: "Manager: the agent's title, detail and the items it would return. They start out returned."
        },
        {
          name: "agent",
          type: "Actor",
          default: "Policy agent",
          description: "Who wrote the suggestion, for the approval prompt."
        },
        {
          name: "onDecision",
          type: "({ decision, approved, returned, total }) => void",
          description: "Manager: Approve or Deny."
        },
        {
          name: "onComment",
          type: "(text) => void",
          description: "A comment box under the comments."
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
    "Submitting a trip's expenses against a policy, and approving or returning them as a manager.",
    "Any approval of a list of money items where an agent checks the rules first."
  ],
  whenNotToUse: [
    "A single agent action waiting for a yes or no: use [Approval Prompt](/docs/approval-prompt).",
    "Just the transactions: use [Transactions List](/docs/transactions-list)."
  ]
};

export default meta;
