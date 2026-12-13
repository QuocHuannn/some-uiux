import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-approve-an-expense-report",
  title: "Approve an expense report flow",
  description: "Fix what the policy check flagged, submit the report, and see the manager approve what passes and return the rest. Steps: Draft, Submit, Review, Approved.",
  section: "Flows",
  category: "Money flows",
  usedFor: ["Submit a trip's expenses", "Fix policy flags before sending", "Approve with an agent's suggestion", "Return single items", "Show the outcome to the employee"],
  examples: [
    { title: "Draft", controls: ["Restart"], registry: ["flow-approve-an-expense-report"] },
    { title: "Submit", controls: ["Restart"], registry: ["flow-approve-an-expense-report"] },
    { title: "Review", controls: ["Restart"], registry: ["flow-approve-an-expense-report"] },
    { title: "Approved", controls: ["Restart"], registry: ["flow-approve-an-expense-report"] },
  ],
  registry: ["flow-approve-an-expense-report", "expense-report", "approval-prompt"],
  props: [
    {
      title: "ApproveAnExpenseReportFlow",
      rows: [
        { name: "report", type: "ExpenseReportData", description: "The report as the employee drafted it: title, period, employee, items, status, comments. Feed fixes and the outcome back; the flow shows them at once." },
        { name: "policy", type: "Partial<ReportPolicy>", default: "$50 meals, receipts over $25", description: "The limits the policy check flags against." },
        { name: "onReason", type: "(id, reason) => void", description: "The employee's reason for an item over the meal limit." },
        { name: "onAttachReceipt", type: "(id) => void", description: "A receipt was attached to an item." },
        { name: "onAddItem", type: "() => void", description: "Shows Add expense under the draft's items." },
        { name: "onSubmit", type: "() => void | Promise", description: "Send the report to the manager. Submit stays off while a fix is missing; the flow moves on once it resolves." },
        { name: "suggestion", type: "PolicySuggestion", description: "The policy agent's title, reason and the items it would return; they start out returned on the manager's side." },
        { name: "agent", type: "Actor", default: "\"Policy agent\"", description: "Who wrote the suggestion, for the approval card and the decision row." },
        { name: "onDecision", type: "({ decision, approved, returned, total }) => void", description: "The manager approved or denied: the kept items, the returned ones and what the kept ones add up to." },
        { name: "onComment", type: "(text) => void", description: "A comment from the manager's side. It stays on the report the employee sees after." },
        { name: "reviewer", type: "string", default: "\"Your manager\"", description: "Whose name the manager's comments carry on the employee's side." },
        { name: "payout", type: "ReactNode", default: "\"Reimbursement goes out with the next payroll.\"", description: "What the employee reads once the report is approved." },
        { name: "categories", type: "ExpenseCategory[]", default: "six defaults", description: "The category tiles on each row." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "How money is written." },
        { name: "stage / defaultStage / onStageChange", type: "\"draft\" | \"submitted\" | \"review\" | \"approved\"", default: "from report.status", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own; control it to show each person their side." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Draft", moves: "The policy check flags the over-limit meal and the missing receipt with the fix on the row. Submit stays off until both are fixed, then the banner reads Ready to submit.", timing: "until both fixes are in" },
    { state: "Submit", moves: "The report locks with its status steps (Submitted, Checked) and a line that the manager has it. Open the manager's view moves on.", timing: "until the manager opens it" },
    { state: "Review", moves: "The manager's side: the agent's suggestion, its item already returned with Undo, the reason on the flagged row, comments and an approval card for the kept total.", timing: "until Approve or Deny" },
    { state: "Approved", moves: "The employee's side again: Approved in the steps, the returned item struck through, the payroll line and the decision on record.", timing: "stays" },
    { state: "Denied", moves: "Deny on the card: the steps read Denied and the report is back with the employee.", timing: "stays" },
  ],
  worksWith: [
    { slug: "expense-report", title: "Expense Report", note: "Both sides of the report: the employee's fixes and Submit, the manager's returns and decision." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "The manager's Approve or Deny, and the decision row the employee sees after." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-approve-an-expense-report.json`. The flow file is yours to edit; it moves between the two sides and carries the fixes, the manager's comments and the decision across.",
        "Save the fixes from `onReason` and `onAttachReceipt`, send the report from `onSubmit`, and approve the kept items for payroll from `onDecision` (it hands you the kept and returned items and their total). Feed the updated `report` back as it lands. In a real app each person sees their own side: control `stage` from who is signed in and the report's status.",
      ],
    },
  ],
  whenToUse: ["Employees file trips or projects as one report and a manager signs it off.", "A policy check or an agent flags items before a person decides."],
  whenNotToUse: ["One receipt at a time: use the [Scan a receipt flow](/docs/flow-scan-a-receipt).", "Approving an agent's action rather than spending: use the [Approve a tool call flow](/docs/flow-approve-a-tool-call)."],
};

export default meta;

export const flow: FlowSpec = {
  order: 2,
  domain: "money",
  blocks: ["expense-report", "approval-prompt"],
  states: ["approval", "ready", "done"],
  phone: true,
  steps: [
    {
      id: "draft",
      label: "Draft",
      hint: "2 items to fix",
      caption: "The policy check flags an over-limit meal and a missing receipt with the fix on the row; Submit waits until both are fixed.",
      state: "approval",
      data: ["report", "policy?", "categories?"],
      callbacks: ["onReason(id, reason)", "onAttachReceipt(id)"],
    },
    {
      id: "submit",
      label: "Submit",
      hint: "With the manager",
      caption: "The report locks, the steps show it submitted and checked, and the reason stays on the dinner. Open the manager's view to review it.",
      state: "done",
      data: [],
      callbacks: ["onSubmit()"],
    },
    {
      id: "review",
      label: "Review",
      hint: "Approve or return",
      caption: "The policy agent suggests returning the dinner, so it starts out returned; Undo keeps it. Approve pays the rest, Deny sends it all back.",
      state: "approval",
      data: ["suggestion?", "agent?"],
      callbacks: ["onDecision({ decision, approved, returned, total })", "onComment(text)"],
    },
    {
      id: "approved",
      label: "Approved",
      hint: "Paid with payroll",
      caption: "The employee sees Approved in the steps, the returned dinner struck through, when the money comes and the decision on record.",
      state: "done",
      data: [],
      callbacks: [],
    },
  ],
};
