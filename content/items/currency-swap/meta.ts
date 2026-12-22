import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "currency-swap",
  title: "Currency Swap",
  description:
    "Exchange money between two currencies. Type what you pay or what you want to get and the other amount follows; turn the pair round and the figures cross over. It asks your backend for a rate, counts down until the next one, takes the fee into account, checks the balance and sends the order.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Travel and multi-currency accounts", "Paying a balance out in the local currency", "Treasury and accounting tools"],
  examples: [
    { title: "Currency Swap", controls: [], registry: ["currency-swap"] },
    { title: "Paying out in đồng", controls: [], registry: ["currency-swap"] },
  ],
  registry: ["currency-swap"],
  props: [
    {
      rows: [
        { name: "currencies", type: "{ code, balance? }[]", default: "required", description: "ISO codes, two or more. With a balance, paying more than it is refused before anything is sent." },
        { name: "getQuote", type: "(from, to, signal) => Promise<{ rate, fee?, validFor? }>", default: "required", description: "A rate for the pair. fee is a share of the amount paid (0.004 is 0.4%); validFor is in seconds. The signal aborts once the answer is not needed." },
        { name: "onSwap", type: "(order) => void | Promise<void>", default: "required", description: "Sends { from, to, pay, get, fee, rate } in major units. A thrown error's message is shown." },
        { name: "defaultFrom / defaultTo / onPairChange", type: "string / string / (from, to) => void", default: "the first two", description: "The pair at first, and each change of it." },
        { name: "defaultAmount", type: "number", description: "What is paid at first, in major units." },
        { name: "title", type: "string", default: '"Swap currency"', description: "Heading, and the name of the form." },
        { name: "locale", type: "string", default: '"en-US"', description: "Grouping, decimal marks and currency names." },
        { name: "labels", type: "Partial<CurrencySwapLabels>", default: "English", description: "Every other word on the card and what screen readers hear, for another language." },
        { name: "className", type: "string", description: "Classes for the card." },
      ],
    },
  ],
  handles: [
    "Keeps the amount you typed and moves the other one when the rate changes.",
    "Asks for the next rate just before the old one runs out and waits while the tab is hidden. If the old one runs out first, its figure dims and cannot be sent.",
    "Holds the figures still while a swap is on its way, even if a new rate comes in.",
    "Drops an answer that arrives after the pair has changed.",
    "Works in each currency's own smallest unit: cents for euros, thousandths for dinars, whole yen and đồng.",
    "Refuses amounts past twelve digits instead of rounding them.",
    "Turns the pair round when you choose the currency of the other side.",
    "Reads amounts pasted in any common format.",
  ],
  states: [
    { state: "Typing", moves: "The other amount rolls to its new figure", timing: "travel (420ms)" },
    { state: "Turn round", moves: "The two rows trade places, the arrows turn", timing: "glide (about 410ms)" },
    { state: "Rate running out", moves: "The ring empties, then fills with the new rate", timing: "as long as the rate holds" },
    { state: "Sent", moves: "The form empties and says what was swapped", timing: "instant" },
    { state: "Reduced motion", moves: "Figures and rows change at once; the ring drops once a second", timing: "0ms" },
  ],
  worksWith: [
    { slug: "money-input", title: "Money Input", note: "One amount in one currency." },
    { slug: "transfer-modal", title: "Transfer Modal", note: "Sending money to someone, with a review." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Both amounts are labelled text fields and both currencies are native selects. The result is announced once you stop typing, not on every key and not when a rate only refreshes. A balance that is too small is described to the field. The main button keeps the focus while it works and through a retry.",
      ],
    },
  ],
  whenToUse: ["Both amounts matter and the rate moves."],
  whenNotToUse: ["A price shown in another currency: put it in the text.", "Sending to another person: use [Transfer Modal](/docs/transfer-modal)."],
};

export default meta;
