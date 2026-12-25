import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "donation-form",
  title: "Donation Form",
  description:
    "Give once or every month: set amounts that each say what they pay for, an amount of your own, and the card fee on top if you like. The sums show what is charged and what arrives, and a payment that fails keeps the choice.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Giving to a cause, once or every month", "Club, school and parish collections", "The step before a checkout"],
  examples: [
    { title: "Donation Form", controls: [], registry: ["donation-form"] },
    { title: "Keeping a station on air", controls: [], registry: ["donation-form"] },
    { title: "A roof for the playgroup", controls: ["The bank says"], registry: ["donation-form"] },
  ],
  registry: ["donation-form"],
  props: [
    {
      title: "DonationForm",
      rows: [
        { name: "title / description / recipient", type: "ReactNode / ReactNode / string", default: "A sample cause", description: "What the money is for, and who it reaches." },
        { name: "amounts", type: "{ once?: number[], monthly?: number[] }", default: "Four of each", description: "The amounts to choose from, in minor units. Leave one kind out and the switch goes." },
        { name: "defaultOften / defaultAmount", type: "\"once\" | \"monthly\" / number", default: "\"once\" / the second amount", description: "What is chosen at first." },
        { name: "units", type: "{ cost, one, many }[]", default: "Sample things", description: "What the money pays for. An amount is said in the dearest whole things first, two kinds at most." },
        { name: "fee", type: "{ rate, fixed } | null", default: "2.9% and 30 cents", description: "The card fee, and the offer to cover it. null says nothing about fees." },
        { name: "min / max", type: "number / number", default: "200 / 500000", description: "The smallest and the largest gift." },
        { name: "monthlyNote", type: "ReactNode", default: "When it is taken and how to stop", description: "Shown under a monthly gift." },
        { name: "onSubmit", type: "(gift) => void | Promise", description: "gift has often, amount, coversFee, charge, fee and arrives. Return the promise of your payment: if it rejects with an Error, its message is shown." },
        { name: "thanks / errorText", type: "string | (gift) => string / string", default: "A thank you / what went wrong", description: "Said after it was given, and when it failed without a message." },
        { name: "currency / locale", type: "string / string", default: "\"USD\" / \"en-US\"", description: "ISO 4217 code and the locale for every amount. Fixed by default, so server and client print the same text." },
        { name: "headingLevel / className", type: "2 | 3 | 4 / string", default: "3 / -", description: "The level of the title, and classes for the card." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of title, description, recipient, units or amounts is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "What an amount pays for is worked out from what arrives, after the fee, so the cards, the sentence and the sums give one answer.",
    "Covering the fee charges the smallest amount that leaves the whole gift, to the cent.",
    "Once and monthly each keep their own choice, your own amount included.",
    "A payment that fails keeps everything, and nothing can change while one is on its way.",
    "It takes no card details: hand the gift to your checkout.",
  ],
  states: [
    { state: "Pick an amount", moves: "The card is outlined and the sentence under it changes", timing: "120ms" },
    { state: "Another amount", moves: "The field unfolds, with the caret in it after a press", timing: "410ms" },
    { state: "Sending, failed", moves: "A spinner in the button; then one line above it", timing: "until answered" },
    { state: "Given", moves: "The sums stay as a receipt, under a thank you", timing: "0ms" },
  ],
  worksWith: [
    { slug: "card-input", title: "Card Input", note: "For the step after this one." },
    { slug: "money-input", title: "Money Input", note: "The field for an amount of one's own." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The amounts are native radio buttons, so arrow keys go through them without leaving the group. An empty amount moves the focus to the field and says what is wrong. After giving, the focus goes to the thank you, and back to the amounts with Give again."] },
  ],
  whenToUse: ["People decide how much, and seeing what it does helps them.", "Some would like to pay the card fee as well."],
  whenNotToUse: ["A tip on top of a bill, or a fixed price.", "Gifts that need an address or a tax form: put those in a step of your own after this one."],
};

export default meta;
