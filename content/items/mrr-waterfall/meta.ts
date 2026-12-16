import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mrr-waterfall",
  title: "MRR Waterfall",
  description:
     "Recurring revenue walked from the opening figure of a period to the closing one: an opening bar, floating steps for new customers, upgrades, win-backs, downgrades and cancellations, and a closing bar, on an axis fitted to the levels in play. Closing MRR with its change, net retention, quick ratio and accounts lost sit above it. Switch between months or the quarter and every bar and the axis spring to the new figures; the indexed view sets the opening to 100 so periods of any size compare. Choose a bar and a side list shows its biggest customers, with the remainder folded into one row.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A board pack slide on how MRR got from the start of the quarter to the end",
    "A month-end review where any step of the bridge opens its customer list",
    "Comparing months of different sizes with the opening set to 100",
  ],
  examples: [
    { title: "MRR Waterfall", controls: [], registry: ["mrr-waterfall"] },
    { title: "Controlled, indexed to the opening", controls: ["Unit", "Bar"], registry: ["mrr-waterfall"] },
    { title: "Edge cases", controls: ["Data"], registry: ["mrr-waterfall"] },
  ],
  registry: ["mrr-waterfall"],
  props: [
    {
      rows: [
        { name: "periods", type: "MrrPeriod[]", default: "required", description: "{ id, label, caption, startLabel, endLabel, startMrr, startAccounts?, movements }. Each movement is { kind, amount, count, accounts?, label?, short? } with kind new, expansion, reactivation, contraction or churn and a positive amount; contraction and churn count down. The closing figure is computed from them, so the bridge always adds up." },
        { name: "period / defaultPeriod / onPeriodChange", type: "string / string / (id) => void", default: "last period", description: "The period shown, controlled or not. With one period there is no switch." },
        { name: "selected / defaultSelected / onSelectedChange", type: "MrrBarKey", default: "first movement", description: "The chosen bar: \"start\", \"end\" or a movement kind. Fires only when the choice changes." },
        { name: "unit / defaultUnit / onUnitChange", type: "\"currency\" | \"percent\"", default: "\"currency\"", description: "Money, or the indexed view where the opening reads 100 and every bar, label and customer row is relative to it." },
        { name: "currency", type: "string", default: "\"$\"", description: "Symbol in front of every amount." },
        { name: "accountLimit", type: "number", default: "5", description: "Customers listed per movement, biggest first; the rest of the amount shows as one \"Everyone else\" row with how many more." },
        { name: "title / description", type: "ReactNode", default: "\"Recurring revenue bridge\" / the period's caption", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Gives every period the same bars in bridge order (a kind missing from one period draws as a hairline at zero), so a switch can morph bar by bar instead of redrawing",
    "Fits the axis to the levels the bridge passes through and leaves room under the lowest one, so the opening and closing bars keep their height and carry a break mark when the axis does not reach zero",
    "Plays one critically damped spring for the bars, connectors, labels and axis; a second switch mid-flight starts from what is drawn",
    "Net retention is (opening + upgrades + win-backs − downgrades − cancellations) ÷ opening; the quick ratio divides everything gained by everything lost (\"No losses\" when nothing was lost); accounts lost needs a customer count at the opening",
    "Moves the panel beside the chart from an 800px container and under it below that; drops the value labels on bars too narrow to hold them, except for the selected one",
  ],
  states: [
    { state: "Period or unit switch", moves: "Bars, connectors and axis spring to the new levels; closing MRR counts; ratios settle with a short rise", timing: "spring, about 450ms, no overshoot" },
    { state: "Select a bar", moves: "Its column tints, the marker under the axis slides, the panel rows rise in one after another and their share bars fill", timing: "180ms, 30ms stagger" },
    { state: "Mouse hover", moves: "The column under the pointer tints lightly", timing: "instant" },
    { state: "Focus", moves: "Inset ring on the selected bar's column", timing: "instant" },
    { state: "Empty", moves: "A dashed note instead of the bridge", timing: "instant" },
    { state: "Reduced motion", moves: "Bars, figures and rows land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "waterfall-chart", title: "Waterfall Chart", note: "The general bridge for any total, with subtotals and a tooltip." },
    { slug: "revenue-explorer", title: "Revenue Explorer", note: "MRR and its parts month by month, with a brush to zoom." },
    { slug: "segmented-control", title: "Segmented control", note: "The period and unit switches." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The bars are one radio group and one tab stop: Left and Right (or Up and Down) move the selection and wrap at the ends, Home and End jump to the opening and closing bars. A bar's accessible name is a full sentence with the movement, its signed amount in words and the number of customers.",
        "Selecting a bar, switching the period or the unit announces the change once through a polite live region. The drawn figures are hidden from assistive tech while they count, and a hidden table lists every bar with its change and customer count.",
        "Gains and losses never depend on colour alone: every amount carries a sign.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["Pass positive amounts and let the kind give the sign. The listed customers should be the biggest ones; their sum may fall short of the movement, and the difference shows as \"Everyone else\"."],
    },
  ],
  whenToUse: [
    "Explaining how recurring revenue moved between two dates, and which customers moved it.",
    "Board and finance reporting where each month or quarter needs the same bridge.",
  ],
  whenNotToUse: [
    "MRR across many months: use Revenue Explorer.",
    "A bridge for something other than subscription revenue, or with subtotals: use Waterfall Chart.",
    "How signup cohorts hold on over time: use Retention Explorer.",
  ],
};

export default meta;
