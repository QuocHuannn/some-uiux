import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-charity",
  title: "Charity",
  description:
    "The site of a small charity with one job, where a washing line is the calculator. The charity is a van with washing machines in it; one load costs $3.40, and every piece of laundry on the line is one load. Choose an amount and the line fills to exactly what is left of it after the card fee, with a last piece in outline that is only partly paid; switch to time and it shows what a shift gets through. Gifts are given once or monthly, with the fee, the tax receipt and a refused card handled in plain words, and a monthly gift can be changed, skipped, repaired or stopped. The volunteer rota is the same line: bare pegs are free places. People who need the service come first in the header.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A small charity, food bank or community project that takes gifts", "A nonprofit that needs volunteers for shifts with limited places", "A donation page with one-time and monthly giving", "The page a \"your payment failed\" email links to"],
  examples: [
    { title: "Charity", controls: [], registry: ["template-charity"] },
    { title: "A monthly gift that failed", controls: [], registry: ["template-charity"] },
    { title: "Volunteers first", controls: [], registry: ["template-charity"] },
  ],
  registry: ["template-charity"],
  props: [
    {
      rows: [
        { name: "charity", type: "Charity", default: "a made-up laundry van in Nova Scotia", description: "Everything on the page. `unit` is what you count in and what one costs, `gift` the amounts offered, limits, card fee and receipt rule, `year` last year's figures, `help` where people who need you find you, `shifts` the roles and when sign-up closes. Money is in cents." },
        { name: "onGive", type: "(gift, card) => Promise<string>", default: "a made-up bank", description: "Charges the card and returns the receipt number. Reject with an Error to keep the form and show its message." },
        { name: "onMonthly", type: "(next, why, card?) => Promise<void>", description: "Saves a change to a monthly gift. `why` is amount, skip, card or stop; with card, a month that failed is charged now." },
        { name: "defaultMonthly", type: "Monthly", description: "Opens on a monthly gift that exists, as from a link in an email. With `failed` set, the page starts with what went wrong and four ways on." },
        { name: "getShifts", type: "(from) => Promise<Shift[]>", default: "a made-up rota", description: "The rota from an ISO day on, with places and how many are taken by role. Read again after every sign-up. A rejection shows a message with Try again." },
        { name: "onSignup / onCancel", type: "(signup) => Promise<void>", description: "Takes places, or gives them back. Reject `onSignup` with an Error when somebody was faster; the rota is read again and what was typed stays." },
        { name: "defaultWay / defaultAmount", type: "\"money\" | \"time\" / number", default: "\"money\" / the second amount", description: "What the line shows first." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "charity-data.ts", description: "CHARITY, its types, the fabrics and the demo rota. charity-utils.ts holds the sums and dates without React; washing-line.tsx fourteen pieces of laundry and both lines." },
      ],
    },
  ],
  handles: [
    "Counts what a gift does with the money that arrives, not the money that leaves the card, and shows the fee as a line of its own.",
    "Offers to cover the fee, unticked, with the exact amount: the smallest charge that still leaves the whole gift.",
    "Takes any amount between the limits, says why when it is too small, and keeps the line in view on a phone while the amount is chosen.",
    "Asks for an address only when a tax receipt is wanted, and only from the amount it can be written for. The receipt downloads as a file.",
    "Says what a refused card means: nothing was taken, and nothing typed is lost.",
    "Runs a monthly gift: another card, another amount, a skipped month, or a stop without having to say why. The page names the month that is skipped, and an extra gift beside it is always given once. One started on the 31st is taken on the last day of shorter months and goes back to the 31st.",
    "Fills shifts by role with real places: more people than are free cannot be entered, full roles cannot be chosen, and a second shift at the same time is refused.",
    "Closes sign-up shortly before a shift, on the charity's clock, and gives a number to ring instead. A place that is given back is free at once.",
    "Says where the van is today, or when it is next out.",
  ],
  states: [
    { state: "Another amount", moves: "New pieces drop onto the line and the rest move along; a full line starts another behind it", timing: "440ms" },
    { state: "Partly paid", moves: "The next piece hangs there in outline", timing: "at once" },
    { state: "More than fits", moves: "Five full lines, and a note of how many more there are", timing: "at once" },
    { state: "Idle", moves: "The laundry sways, each piece at its own pace, only while it is on screen", timing: "every 4 seconds" },
    { state: "Monthly charge refused", moves: "The line has one outline until it is paid", timing: "at once" },
    { state: "Reduced motion", moves: "Nothing sways or drops; the count is the same", timing: "0ms" },
  ],
  worksWith: [
    { slug: "card-input", title: "Card Input", note: "Installed with it. Card number, expiry and code, checked as they are typed." },
    { slug: "money-input", title: "Money Input", note: "Installed with it. The visitor's own amount." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Stopping a gift, giving a place back." },
    { slug: "number-field", title: "Number Field", note: "Installed with it. How many people come along." },
    { slug: "goal-tracker", title: "Goal Tracker", note: "Progress towards one sum, for an appeal with an end." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The lines are decorative. The sentence beside the amount has the same number and is announced when it changes; each shift says what is free by role.",
        "Errors move focus to the field, and every result (given, paid, stopped, signed up, given back) moves it to the sentence that says so.",
      ],
    },
    {
      title: "Taking real money",
      paragraphs: [
        "The card fields are a demo, and nothing is charged. With a payment provider, put its hosted fields in their place so card numbers never reach your code, and send the charge with a key that stops a second press from paying twice.",
        "`gift.fee` must match your provider's contract, and `unit.costs` your books: the page adds them up and prints the result. Which receipts count for tax, and what must be on them, depends on where you are registered.",
      ],
    },
    {
      title: "Your own charity",
      paragraphs: [
        "Choose a unit people can picture and that costs little: a meal, a bundle, a lift. The baby clothes example changes the data and the fabrics and nothing else. If your unit is not something that hangs on a line, replace `Laundry` in washing-line.tsx with a drawing of your own and keep the counting.",
        "Headings use Verdana, which most systems have; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["One clear thing that a small amount pays for.", "You need hands as much as money."],
  whenNotToUse: ["Selling something: start from [Storefront](/docs/template-storefront).", "Only a payment step inside your own app: use [Checkout](/docs/checkout)."],
};

export default meta;
