import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "price-history",
  title: "Price History",
  description: "What a product has cost over time, and whether today is a good day to buy it. A step line per shop with the lowest and highest price marked, a sentence that puts today's price in its place, and a target line people drag or type to be told when the price gets there.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["Product pages and wish lists", "Comparing shops", "Fares, rooms and second-hand prices"],
  examples: [
    { title: "Price History", controls: ["Look again in a week"], registry: ["price-history"] },
    { title: "One shop, in yen", controls: [], registry: ["price-history"] },
    { title: "From no price to the first ones", controls: ["What is known", "Nothing yet One price Sold out"], registry: ["price-history"] }
  ],
  registry: ["price-history"],
  props: [
    {
      title: "PriceHistory",
      rows: [
        { name: "shops", type: "readonly PriceShop[]", default: "required", description: "{ id, name, points, href? }. A point is { at, price }: the moment a price began, in minor units, or null when it went off sale. Only changes are needed. Days are shown in UTC, and a time without a zone is read as UTC." },
        { name: "title / label", type: "ReactNode / string", default: "required", description: "What it is; the name of the chart for screen readers." },
        { name: "now", type: "number | string", default: "the latest change", description: "When the prices were last looked at. The last price is drawn up to here." },
        { name: "currency / locale", type: "string / string", default: "\"EUR\" / \"en-US\"", description: "ISO 4217 code and how prices and dates are written." },
        { name: "ranges / defaultRange / onRangeChange", type: "PriceRange[] / string / (id) => void", default: "30 days, 90 days, 1 year, all", description: "{ id, label, days, words }. A range that would show no more than the one before it is left out." },
        { name: "onWatch", type: "(price | null) => void | Promise", description: "Save the target, or null when it is no longer wanted. A promise shows a spinner, a rejection says it was not saved. Without it there is no target." },
        { name: "watching / defaultWatching", type: "number | null", default: "null", description: "The saved target in minor units." },
        { name: "height / className", type: "number / string", default: "240 / -", description: "Height of the plot in px." }
      ]
    },
    {
      title: "Helpers in price-history-utils.ts",
      rows: [
        { name: "judgePrice", type: "(spans, now) => PriceJudgement", description: "low, usual, high and the others, with how much of the time it cost less and more. By time held, so a one-day sale does not make a price usual." },
        { name: "spansOf / bestSpans / priceAt", type: "functions", description: "Points as stretches of time; the best price over several shops; the price at a moment. Use them on the server to decide whom to tell." }
      ]
    },
    {
      title: "Keys",
      rows: [
        { name: "← → Home End", type: "on the chart", description: "Go from one price change to the next. The day and every shop's price are read out." },
        { name: "↑ ↓ PgUp PgDn", type: "on the target", description: "Move it by a round step, about half a percent of the price." }
      ]
    }
  ],
  handles: [
    "No price yet, one single price, and prices that load after the page.",
    "Off sale: the line stops and starts again, and today's price says so with the last one it had.",
    "The headline, the marks and the sentence follow the best price of the shops that are switched on, which is drawn full while dearer shops step back. Switch one off and the sentence, the marks and the scale follow.",
    "The target can be lower than anything on the chart: let go, and the scale makes room below it.",
    "The target is reached: it says where, in the same place where the target was set.",
    "Without a target of your own the line waits a little under the lowest price.",
    "Currencies without cents, and prices from a few cents to millions."
  ],
  states: [
    { state: "Range or shop changed", moves: "The lines glide to the new scale", timing: "about 450ms, at once with reduced motion" },
    { state: "Target held", moves: "The handle fills and follows the hand; the scale stands still until it is let go", timing: "at once" },
    { state: "Saving, saved, not saved, reached", moves: "One line under the target says which", timing: "until answered" }
  ],
  worksWith: [
    { slug: "number-field", title: "Number Field", note: "The target as a number." },
    { slug: "receipt-card", title: "Receipt Card", note: "After they bought it." }
  ],
  notes: [
    { title: "Telling people", paragraphs: ["This item draws the target and hands it to you. Sending the message is up to your server: when a new price comes in, compare it with the targets you saved."] },
    { title: "Which one to use", paragraphs: ["Prices that trade all day, with open and close, are a [Candlestick Chart](/docs/candlestick-chart). A total made of parts over time is an [Area Trend Card](/docs/area-trend-card)."] }
  ],
  whenToUse: ["A price that changes now and then and holds in between.", "People who can wait for a better one."],
  whenNotToUse: ["Values that move all the time: a [Chart](/docs/chart) with a line."]
};

export default meta;
