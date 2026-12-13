import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-cancel-an-idle-subscription",
  title: "Cancel an idle subscription flow",
  description: "Spot the plan nobody has opened in two months, see what cancelling saves, cancel it, and check its past charges. Steps: Subscriptions, Details, Cancelled.",
  section: "Flows",
  category: "Money flows",
  usedFor: ["Personal finance apps", "SaaS spend clean-up", "Cancel from a reminder email", "Show what a plan cost so far", "Recurring charges review"],
  examples: [
    { title: "Subscriptions", controls: ["Restart"], registry: ["flow-cancel-an-idle-subscription"] },
    { title: "Details", controls: ["Restart"], registry: ["flow-cancel-an-idle-subscription"] },
    { title: "Cancelled", controls: ["Restart"], registry: ["flow-cancel-an-idle-subscription"] },
  ],
  registry: ["flow-cancel-an-idle-subscription", "subscriptions", "transactions-list"],
  props: [
    {
      title: "CancelAnIdleSubscriptionFlow",
      rows: [
        { name: "subscriptions", type: "Subscription[]", description: "The recurring charges, each with its next date, history and last use." },
        { name: "transactions", type: "Transaction[]", description: "Past charges; the cancelled plan's are shown after it is cancelled." },
        { name: "today", type: "Day", description: "\"2026-12-18\": the day the cues and the next 7 days count from." },
        { name: "onCancel", type: "(subscription) => void | Promise<void>", description: "Cancel with the merchant. The plan leaves the list right away." },
        { name: "onKeep", type: "(subscription) => void", description: "Keep was chosen on the plan's sheet." },
        { name: "reminders / onRemindersChange", type: "string[] / (ids) => void", description: "Ids with a reminder on. Controlled; leave it out and the block keeps its own." },
        { name: "unusedAfter", type: "number", default: "30", description: "Days without use that count as unused." },
        { name: "categories / currency / locale", type: "ExpenseCategory[] / string / string", default: "\"USD\"", description: "Category list and formatting." },
        { name: "defaultCancelled", type: "string", description: "Start on a plan already cancelled (a deep link from the cancel email)." },
        { name: "defaultOpen", type: "string", description: "Open this subscription's sheet at first, for a link straight to cancel this plan." },
        { name: "stage / defaultStage / onStageChange", type: "\"list\" | \"cancelled\"", default: "\"list\"", description: "Controlled or uncontrolled stage." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Subscriptions", moves: "Recurring charges with the next 7 days and a cue per plan; the idle one reads Unused 61 days.", timing: "static" },
    { state: "Details", moves: "The plan's sheet: what it costs a year, its history, last use and Keep or Cancel.", timing: "until a choice" },
    { state: "Cancelled", moves: "The plan leaves the list and its past charges open, with what cancelling saves and the charge that will not happen.", timing: "after Cancel" },
  ],
  worksWith: [
    { slug: "subscriptions", title: "Subscriptions", note: "The list, the unused cue and the Keep or Cancel sheet." },
    { slug: "transactions-list", title: "Transactions List", note: "The cancelled plan's past charges." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-cancel-an-idle-subscription.json`.",
        "Wire `onCancel` to cancel with the merchant; the flow only reports the choice and moves on at once. Link a reminder email to the flow with `defaultOpen` (the plan's sheet) or `defaultCancelled` (its charges).",
      ],
    },
  ],
  whenToUse: ["People pay for plans they forget about, and you can see when each was last used.", "You want the cancel to come with proof: what it saved, what will not be charged."],
  whenNotToUse: ["Cancelling the person's own plan with you: use Cancel Flow, which asks why and offers to pause."],
};

export default meta;

export const flow: FlowSpec = {
  order: 4,
  domain: "money",
  blocks: ["subscriptions", "transactions-list"],
  states: ["ready", "approval", "done"],
  phone: true,
  steps: [
    { id: "subscriptions", label: "Subscriptions", hint: "1 unused for 61 days", caption: "Recurring charges with the next 7 days and a cue per plan; the idle one reads Unused 61 days.", state: "ready", data: ["subscriptions", "today", "unusedAfter?"], callbacks: ["onRemindersChange(ids)"] },
    { id: "details", label: "Details", hint: "Keep or cancel", caption: "The idle plan's sheet: a year of it, the last time anyone used it, and Keep or Cancel.", state: "approval", data: [], callbacks: ["onKeep(subscription)", "onCancel(subscription)"] },
    { id: "cancelled", label: "Cancelled", hint: "Past charges", caption: "The plan is gone from the list; its past charges show what it cost and the charge that will not come.", state: "done", data: ["transactions"], callbacks: [] },
  ],
};
