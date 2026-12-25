import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "price-estimate",
  title: "Price Estimate",
  description:
    "A price range that narrows with every answer. Each question says how much its answer can take off the range, and then how much it did; not knowing is an answer too, and the lines always add up to the range on show.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["A first price for a job nobody has seen yet", "Movers, painters, repairs, made-to-order things", "Showing which question matters most to the price"],
  examples: [
    { title: "Price Estimate", controls: [], registry: ["price-estimate"] },
    { title: "Painting a flat", controls: [], registry: ["price-estimate"] },
    { title: "A cake for Saturday", controls: [], registry: ["price-estimate"] },
  ],
  registry: ["price-estimate"],
  props: [
    {
      title: "PriceEstimate",
      rows: [
        { name: "title / description", type: "ReactNode / ReactNode", default: "A sample job", description: "What is being priced." },
        { name: "base", type: "{ label, price: number | [low, high] }", default: "A sample job", description: "What is always in the price, in minor units." },
        { name: "questions", type: "{ id, ask, hint?, options, when? }[]", default: "A sample job", description: "Each option is { id, label, add?, line?, note? }. add is one amount or [low, high] in minor units, negative for a saving; line is what the sums call it. when: { question, is } asks a question only after those answers to an earlier one." },
        { name: "value / defaultValue / onValueChange", type: "Record<string, string> / Record<string, string> / (answers, result) => void", default: "- / {} / -", description: "Option id by question id. result has the answers, the range and how many questions are open." },
        { name: "unsureLabel", type: "string | null", default: "\"I don’t know\"", description: "The answer for people who can't say. null leaves it out." },
        { name: "footer", type: "ReactNode | (result) => ReactNode", description: "Under the sums, such as a button that books." },
        { name: "currency / locale", type: "string / string", default: "\"USD\" / \"en-US\"", description: "ISO 4217 code and the locale for every amount. Fixed by default, so server and client print the same text." },
        { name: "headingLevel / className", type: "2 | 3 | 4 / string", default: "3 / -", description: "The level of the title, and classes for the card." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of base or questions is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "The scale is as wide as the price was before the first answer, so what an answer takes off stays to be seen.",
    "The lines add up to the total at both ends, open questions included.",
    "Not knowing is an answer: it says how much wider it leaves the range.",
    "Changing an answer that opened another question keeps what was answered there, for when somebody comes back to it. It no longer counts and is not reported, so with value it is up to you to remember it.",
    "Amounts are whole cents, so nothing drifts.",
  ],
  states: [
    { state: "Answer", moves: "The bar shortens from the ends that are ruled out; the price settles in", timing: "410ms" },
    { state: "Another question comes up", moves: "It unfolds in place", timing: "410ms" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "blocked-button", title: "Blocked Button", note: "For a footer button that needs some answers first." },
    { slug: "pricing-calculator", title: "Pricing Calculator", note: "When the price is exact and depends on amounts." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Every question is a radio group under its own heading: Tab goes from question to question and the arrow keys pick. The range is a polite live region, so a new price is read out after each answer."] },
  ],
  whenToUse: ["The real price depends on things you only see on the spot.", "People should learn what makes it dear or cheap."],
  whenNotToUse: ["A plan with seats and usage: use [Pricing Calculator](/docs/pricing-calculator).", "Prices that multiply each other, such as length by width. Answers here add up."],
};

export default meta;
