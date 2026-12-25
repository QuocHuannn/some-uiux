import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "usage-billing",
  title: "Usage Billing",
  description:
    "The billing page of a product priced by usage. Two figures open it (the month to date against the budget, and where the month is heading) above a chart of the running total that draws itself once, carries on as a dashed estimate to the last day and shows the budget and every spend alert as lines; the arrow keys walk it day by day. Each meter is set against its plan limit with the estimate shaded behind and a warning when it is close, heading over or already over. Spend alerts are edited in place and their lines glide as you type. The plan card opens an upgrade sheet that grows out of it, lists every new limit and the prorated charge, and folds back once paid, when the bars shrink to the new limits. Invoices download with a spinner and a tick.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Billing for an API or infrastructure product", "Spend alerts and invoices in one place", "Upgrades prompted by limits", "Showing where usage is heading this month"],
  examples: [
    { title: "Usage Billing", controls: [], registry: ["usage-billing"] },
    { title: "Your own data", controls: [], registry: ["usage-billing"] },
    { title: "Edge cases", controls: ["Case", "Day 2, top plan, nothing yet Past budget, five alerts"], registry: ["usage-billing", "segmented-control"] },
  ],
  registry: ["usage-billing"],
  props: [
    {
      rows: [
        { name: "cycle", type: "{ month, days, today }", default: '{ month: "April", days: 30, today: 17 }', description: "The billing month, its length and today. Days are labelled with the month's first three letters." },
        { name: "dailySpend", type: "number[]", default: "17 sample days", description: "Charges per day so far; the count is the days gone. The estimate carries the last seven days' average to the end of the month." },
        { name: "budget", type: "number", default: "4500", description: "The monthly budget, a solid line on the chart and one of the three figures." },
        { name: "meters", type: "UsageMeter[]", default: "four sample meters", description: "{ id, name, unit, used, peak?, overage?, compact? }. peak meters (concurrent streams, seats) are not projected; overage is the price past the limit; compact prints 61.2M." },
        { name: "plan / nextPlan", type: "BillingPlan / BillingPlan | null", description: "{ id, name, price, limits, perks }. limits are keyed by meter id so an upgrade can redraw every bar. nextPlan null says the plan is the largest; left out, nothing is said." },
        { name: "rules / onRulesChange", type: "BudgetRule[] / (rules) => void", description: "Spend alerts { id, amount, email, chat }, at most five. The panel shows with either prop, so a first alert can be added from an empty list. Lines follow while an amount is typed; the list re-sorts and onRulesChange fires on Enter, leaving the field, a channel toggle, add or remove." },
        { name: "invoices", type: "BillingInvoice[]", description: "{ id, number, period, issued, amount, status: paid | open | failed }. Number and issue date hide below 520px." },
        { name: "card", type: "{ label, last4, expires }", description: "The payment method in the header and the upgrade sheet; a generic label, no card network needed." },
        { name: "onUpgrade", type: "(plan) => Promise<void>", description: "Charges for the new plan. Resolving moves the page onto it; rejecting shows your message, such as a bank decline, inside the sheet. Left out, it is simulated and the sheet says no card is charged." },
        { name: "onDownload", type: "(invoice) => Promise<void>", description: "Fetches an invoice. Left out, the download is simulated." },
        { name: "currency / locale / title / className", type: "string", default: '"USD" / "en-US" / "Billing"', description: "Money formatting fixed for server and browser, the heading, and a class on the root." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of cycle, dailySpend, budget, meters, plan, nextPlan, rules, invoices or card is given. Pass one, and what is missing is left out. Each panel shows only with its own data." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "projectTotals(daily, days)", type: "{ perDay, total, line }", description: "The estimate the chart draws: the last seven days' average carried to the end." },
        { name: "meterState(used, limit, projected)", type: '"ok" | "near" | "projected-over" | "over"', description: "The warning a meter shows; near is 80% and up." },
        { name: "prorate(current, next, cycle)", type: "{ daysLeft, nextPart, credit, due }", description: "What the sheet charges today: the new plan for the days left less the unused days of the current one." },
      ],
    },
  ],
  handles: [
    "Draws the running total once when it is first seen, then fades in the estimate, the budget and the alert lines",
    "Walks the chart day by day with the arrow keys, Home and End, reading each day out, and follows the pointer with a tooltip",
    "Glides an alert's line while its amount is typed and re-sorts the list only once the amount is committed",
    "Grows the upgrade sheet out of the plan card with one transform, traps Tab, closes on Escape unless a payment runs, and folds back into the card",
    "Grows every limit after an upgrade so the bars shrink and the warnings clear in place",
    "Keeps invoice download buttons the same width through download, spinner, tick and error",
    "Hands focus to the next alert, to New alert when the last goes, and to the plan card when the sheet closes",
  ],
  states: [
    { state: "First seen", moves: "The line draws from the left; the area, estimate and lines fade in; meter bars fill with a stagger", timing: "900ms; 300ms; 560ms + 60ms each" },
    { state: "Alert amount typed", moves: "Its dashed line glides to the new height", timing: "280ms" },
    { state: "Upgrade sheet", moves: "Grows from the plan card's box, contents fade in after it", timing: "410ms glide; 180ms after 140ms" },
    { state: "Upgrade paid", moves: "The sheet folds back into the card; bars shrink to the new limits", timing: "280ms; 280ms" },
    { state: "Download", moves: "Icon, spinner, tick or alert swap in a fixed box", timing: "until done, then 2s" },
    { state: "Reduced motion", moves: "No draw, stagger or flight; the sheet and states fade", timing: "180ms or less" },
  ],
  worksWith: [
    { slug: "spend-alert", title: "Spend Alert", note: "One alert with its threshold on the spend bar and a message preview." },
    { slug: "usage-meter", title: "Usage Meter", note: "A single allowance on its own, when a whole page is too much." },
    { slug: "settings-layout", title: "Settings", note: "Put this page in the Billing slot of the settings layout." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The chart is a focusable image with a spoken summary of the spend, the estimate, the budget and the alert count; the arrow keys move a cursor whose day and value go to a polite live region. Each meter has the meter role and a value text that names the warning. Every warning carries an icon and words rather than colour alone, and each invoice status a dot and a label. Confirming an upgrade happens in a modal dialog: it takes focus on its heading, keeps Tab inside, makes the page behind inert, and says when no card is charged.",
      ],
    },
    {
      title: "Feeding it",
      paragraphs: [
        "Load daily spend, meters and invoices from your billing provider on the server. Set limits per meter id on both plans so the upgrade can recompute the bars, and call your subscription update in onUpgrade, rejecting with the bank's message on a decline.",
      ],
    },
  ],
  whenToUse: [
    "A billing page for a product charged by API calls, minutes, storage, messages or seats.",
    "Prompting an upgrade as limits come near, with a confirmation that spells out what changes and what it costs today.",
  ],
  whenNotToUse: [
    "Plans priced per seat with nothing metered: use the Billing page in [Settings](/docs/settings-layout).",
    "One alert with its own threshold and channels: use [Spend Alert](/docs/spend-alert).",
    "A single allowance: use [Usage Meter](/docs/usage-meter).",
  ],
};

export default meta;
