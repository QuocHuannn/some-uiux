import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spend-alert",
  title: "Spend Alert",
  description:
    "One budget alert for metered spend, set up in a single card. A bar shows what has been spent this month and where today's pace will land, and the alert line is a thumb on that same bar: drag it, click anywhere on the bar, or use the keys, and it sticks to the marks you set. Next to it sit the monthly budget, a status that dates when the alert will fire, switches for email, team chat and a pager, a choice between running on or pausing new work at the budget, and a live preview of the message people will get. Save and Try the alert run your handlers with loading, error and unsaved states.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Budgets for model or API spend", "Cloud and compute cost alerts", "Overage warnings on usage-based plans", "Choosing where cost alerts go"],
  examples: [
    { title: "Spend Alert", controls: [], registry: ["spend-alert"] },
    { title: "Your own handlers", controls: [], registry: ["spend-alert"] },
    { title: "Edge cases", controls: ["Case", "Over budget, pager only Early month, nothing on"], registry: ["spend-alert", "segmented-control"] },
  ],
  registry: ["spend-alert"],
  props: [
    {
      rows: [
        { name: "spent / projected", type: "number", default: "1874.4 / today's pace carried to the last day", description: "Spend so far (the solid fill) and the expected total at the end of the period (the lighter fill, hatched once it passes the budget)." },
        { name: "period", type: "{ month, day, length, renews }", default: '{ month: "March", day: 19, length: 31, renews: "1 April" }', description: "The billing month, today, its number of days and when it starts over. Used for the projection, the crossing date and the budget hint." },
        { name: "initial", type: "Partial<SpendAlertConfig>", default: "{ budget: 2600, threshold: 75, channels: { email: true, chat: true, pager: false }, onLimit: \"continue\" }", description: "The saved settings. With your own data the budget has no default: the field starts empty. Edits are compared with these to show that changes are not saved yet." },
        { name: "marks", type: "number[]", default: "[50, 75, 90, 100]", description: "Percent marks under the bar. The thumb sticks to one within 2% while dragging; PageUp and PageDown jump between them." },
        { name: "recipients", type: "{ email?, chat?, pager? }", description: "Where each channel delivers, shown on its switch and in the preview. The pager pages only at 100%." },
        { name: "onSave / onTest", type: "(config, signal) => Promise<void>", description: "Save the settings, or send a test to the channels that are on. Reject to show your message; a new request or unmounting aborts signal. Left out, both are simulated and say so." },
        { name: "onEdit", type: "(config) => void", description: "Every edit, with the whole draft." },
        { name: "title / project / meter / sender / savedNote", type: "string / ReactNode", description: "Heading, what the budget covers and what is metered (subtitle and message), the preview's sender, and the footer line while nothing has changed." },
        { name: "currency / locale", type: "string", default: '"EUR" / "en-GB"', description: "Money formatting, fixed so server and browser agree." },
        { name: "className", type: "string", description: "Applied to the card, which fits 320px to 580px." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of project, meter, spent, projected, period, recipients, initial or savedNote is given. Pass one, and what is missing is left out. A missing figure shows as a dash and nothing is worked out from it." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "projectSpend(spent, period)", type: "number", description: "The default projection: today's average daily spend times the days in the period." },
        { name: "crossingDay(spent, line, period)", type: "number | null", description: "The day the alert line is reached at today's pace, or null when it already is or will not be this period." },
        { name: "statusOf(spent, projected, config)", type: '"calm" | "soon" | "alerting" | "over"', description: "The header status, for a list of budgets that must match the card." },
      ],
    },
  ],
  handles: [
    "Sets the alert line on the live spend bar: the thumb follows the pointer one to one, sticks to marks, and glides on clicks and keys",
    "Dates the alert from today's pace and turns the header to soon, past the line or over budget, each with an icon and words",
    "Keeps Save and Try the alert focusable while they run or cannot run, and explains why when pressed",
    "Blocks saving an empty or impossible budget and sends focus to the field",
    "Crossfades the preview between chat, email, pager-only and nothing, in the same box, and washes it once after a test",
    "Sweeps both fills in from the left on first sight, then tracks every budget edit",
  ],
  states: [
    { state: "First seen", moves: "The spend and projection fills grow from the left", timing: "720ms ease-out" },
    { state: "Budget or line change", moves: "Fills and thumb glide; while dragging the thumb follows the pointer exactly", timing: "180ms" },
    { state: "Status, hint, footer", moves: "The line changes in place with a 4px settle, never changing height", timing: "180ms" },
    { state: "Channel switch", moves: "The preview crossfades to the next channel", timing: "160ms" },
    { state: "Test sent", moves: "The preview washes once", timing: "600ms" },
    { state: "Reduced motion", moves: "No growth, glide or wash; every end state is kept", timing: "0ms" },
  ],
  worksWith: [
    { slug: "spend-limits", title: "Spend Limits", note: "Several thresholds, per-project limits and the screen people see once a hard limit is hit." },
    { slug: "usage-billing", title: "Usage Billing", note: "The billing page this card's numbers usually come from." },
    { slug: "usage-forecast", title: "Usage Forecast", note: "A day-by-day chart of the same projection." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The alert line is a slider named by its label, with a value text that gives both the percent and the amount. Arrow keys move it by 1% (10% with Shift), PageUp and PageDown jump between marks, Home and End go to 10% and 100%. The budget field is described by its hint, which also carries the error, and ArrowUp/ArrowDown change it by 100 (1,000 with Shift). Channels are switches named with their destination. Save and test results go to a polite live region.",
      ],
    },
    {
      title: "Feeding it",
      paragraphs: [
        "Pass spend and the period from your usage API and let the card project the month, or pass your own projected figure if you forecast better. Save the config on your server and send the alerts from there; this card only edits settings.",
      ],
    },
  ],
  whenToUse: [
    "Letting a team set one monthly budget and an alert line for metered spend, with the message they will get.",
    "Showing how close this month's spend and pace are to the alert before saving it.",
  ],
  whenNotToUse: [
    "Several thresholds, per-project limits or a hard-limit recovery screen: use [Spend Limits](/docs/spend-limits).",
    "Read-only reporting of usage and invoices: use [Usage Billing](/docs/usage-billing).",
    "Seat-based plans with no metered spend.",
  ],
};

export default meta;
