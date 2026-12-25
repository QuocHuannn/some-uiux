import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-household-budget",
  title: "Household Budget",
  description:
    "A money app for two adults who share a household, where what is safe to spend is a loaf of bread with one slice for every day until payday. Its length is the joint account less the pots less the bills still to come, drawn to scale. Buy something and today's slice is bitten; plan a bill and every slice gets thinner; take money back from a pot and they get thicker; cut Saturday to size and the other days give way. A knife marks where the loaf would end if every day had cost the same. Purchases are sorted one at a time with what each choice does to the slices, and what one paid for both is settled between the two.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["A budget app for a couple or two people who share a flat", "A \"safe to spend\" screen in a banking app", "Pots, bills and one shared account on a phone", "Splitting what one person paid for both"],
  examples: [
    { title: "Household Budget", controls: [], registry: ["template-household-budget"] },
    { title: "Short before payday", controls: [], registry: ["template-household-budget"] },
    { title: "A whole month, in yen", controls: [], registry: ["template-household-budget"] },
  ],
  registry: ["template-household-budget"],
  props: [
    {
      rows: [
        { name: "household", type: "Household", default: "a made-up one in Leith", description: "Two people, the joint account, payday, `pots`, `bills`, `purchases`, days cut to size and what was settled. All money is in minor units of `currency`; `share` is the first person's part in hundredths of a percent." },
        { name: "load", type: "() => Promise<Household>", description: "Gets the household instead. The page shows itself loading, and a retry when it rejects." },
        { name: "onSave", type: "(next, change) => Promise<void>", default: "keeps it on the page", description: "Saves one change, one after the other: sort, unsort, add, drop, move, bill, unbill, size, settle, payday or undo. `next` is the household after it. Reject with an Error and nothing changes on the page; the form stays open with the message." },
        { name: "defaultPerson", type: "string", default: "the first", description: "Who holds the phone. It decides who \"you\" is." },
        { name: "today", type: "string", default: "the demo's day, or today in the household's time zone", description: "An ISO day, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "household-budget-data.ts", description: "HOUSEHOLD and its types. household-budget-utils.ts holds every sum without React, loaf.tsx the bread, budget-dialogs.tsx the six forms." },
      ],
    },
  ],
  handles: [
    "Answers \"can we afford this today\" with one amount, and says how it got there: the account, less the pots, less every bill that falls due before payday.",
    "Keeps today's slice as it was cut this morning. What is spent comes off it first, and only what goes over is shared out among the days that are left.",
    "Never loses a cent: the slices always add up to the loaf, odd cents go to the earliest days, and currencies without cents work the same.",
    "Shows what a choice does before it is made: every pot says what the slices would become, and every form draws the loaf before and after.",
    "Lets a pot that is too small pay what it has, and says what the loaf pays instead.",
    "Counts a weekly bill as often as it falls before payday, and tells you what a later one does to the next loaf. A bill on the 31st is taken on the last day of shorter months, and on the 31st again after that.",
    "Handles a loaf that is gone: how much is missing, and the pot to take it from.",
    "Cuts the next loaf when the pay is in, on payday, before it or after it, with what really came in.",
    "Splits what one paid for both, down the middle or by any share, lets a part of it be settled, and lists only what has happened since the two were last even. It speaks to whoever holds the phone.",
    "Takes back the last change with Undo, and a purchase in the wrong place can be sorted again later. One you typed yourself can be taken out.",
  ],
  states: [
    { state: "Something changes", moves: "Every slice glides to its new thickness", timing: "420ms" },
    { state: "Spent today", moves: "Bites along the top of today's slice, a sixth at a time", timing: "at once" },
    { state: "In a form", moves: "The new loaf with the old one in outline, while typing", timing: "420ms" },
    { state: "Pointer on a slice", moves: "It lifts a little; a press opens that day", timing: "160ms" },
    { state: "Nothing safe left", moves: "Crumbs on the board, and a way to put bread back", timing: "at once" },
    { state: "Reduced motion", moves: "Slices change size at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "money-input", title: "Money Input", note: "Installed with it. Every amount." },
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "Installed with it. The forms: a drawer on a phone, a dialog on a desktop." },
    { slug: "date-picker", title: "Date Picker", note: "Installed with it. When a bill is taken; it reads \"next fri\" too." },
    { slug: "receipt-capture", title: "Receipt Capture", note: "To put a purchase in from a photo." },
    { slug: "template-expense-app", title: "Expense App", note: "When the question is where the money went, by category and by month." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bread is decorative; a sentence with the same amounts stands beside it for screen readers. Pressing a slice is a shortcut for \"Cut one day thicker\", which has the days in a list.",
        "Each form says how the slices change as you type, results are announced with their Undo, and after sorting a purchase focus moves to the next one.",
      ],
    },
    {
      title: "Your own numbers",
      paragraphs: [
        "`apply` in household-budget-utils.ts is the whole model: one change in, a new household out. Run the same function on your server and compare, so two phones that change something at once do not overwrite each other; reject `onSave` when they did.",
        "Money taken by a bill leaves `account` when your bank says so. Move the bill's `due` to its next day in the same step, or it is counted twice; `on` keeps a bill for the 31st from sliding to the 28th for good.",
        "Headings use Palatino, which macOS and Windows have; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["Two people, one account, and one question: how much is left until payday.", "A phone is where it is used."],
  whenNotToUse: ["Reports by category or month: start from [Expense App](/docs/template-expense-app).", "Accounts, savings and net worth on one screen: use [Finance Overview](/docs/template-finance-overview)."],
};

export default meta;
