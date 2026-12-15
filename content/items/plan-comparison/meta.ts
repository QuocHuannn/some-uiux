import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "plan-comparison",
  title: "Plan Comparison",
  description:
    "Your plans side by side in one table that people choose in. A billing switch rolls every price, each plan has a select button and a rail that glides to the chosen column, rows sit in groups that fold, and a switch keeps only the rows that differ. The plan names stick while you scroll; more plans than the width holds scroll inside the block with the feature column pinned, and on phones each feature sits on its own line above the values.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The comparison step of a pricing page", "An in-app upgrade or plan change screen", "Choosing a plan during checkout or onboarding", "Long feature matrices with four or five tiers"],
  examples: [
    { title: "Plan comparison", controls: ["Plans", "Three Five", "Rows", "Standard Long"], registry: ["plan-comparison"] },
    { title: "Upgrade from the current plan", controls: ["Groups", "Folded Open", "Billing", "Switch Fixed"], registry: ["plan-comparison"] },
  ],
  registry: ["plan-comparison"],
  props: [
    {
      title: "PlanComparison",
      rows: [
        { name: "plans", type: "PlanComparisonPlan[]", description: "{ id, name, tagline?, price?, priceLabel?, unit?, badge?, featured?, selectLabel? }. price is one number or one per period id; without it priceLabel shows (\"Custom\"). unit can also differ per period. featured tints the column; badge is a pill beside the name." },
        { name: "groups", type: "PlanComparisonGroup[]", description: "{ id, title, rows, defaultOpen? }. A row is { id, label, hint?, values } with a value per plan id: true, false, \"partial\", a string, or { value, note }." },
        { name: "periods", type: "PlanComparisonPeriod[]", description: "Billing Toggle options ({ value, label, badge?, activeBadge? }) plus note, a line under the switch for that period. Omit for one price per plan." },
        { name: "period / defaultPeriod / onPeriodChange", type: "string", default: "the first period", description: "Controlled or not." },
        { name: "selected / defaultSelected / onSelectedChange", type: "string | null", default: "null", description: "The chosen plan. Pressing the chosen plan's button again clears it." },
        { name: "currentPlan / currentLabel", type: "string / string", default: '— / "Current plan"', description: "The plan the reader is on: its button reads currentLabel and takes no input." },
        { name: "selectedLabel", type: "string", default: '"Selected"', description: "The chosen plan's button label." },
        { name: "differencesToggle / defaultDifferencesOnly", type: "boolean", default: "true / false", description: "The \"Show differences only\" switch: rows that read the same on every plan fold away, and empty groups with them." },
        { name: "collapsible", type: "boolean", default: "true", description: "Group headers fold their rows." },
        { name: "stickyTop", type: "number", default: "0", description: "Offset of the sticky plan names under a fixed site header, px." },
        { name: "maxHeight", type: "number | string", default: '"min(72svh, 44rem)" when the plans do not fit', description: "Caps the table and scrolls it inside the block, names pinned to its top." },
        { name: "currency", type: "string", default: '"$"', description: "Symbol before every price." },
        { name: "title / description / footnote", type: "ReactNode", default: '"Compare plans"', description: "Heading, lead and a muted footer line." },
        { name: "caption / legend", type: "string / boolean", default: '"Plan comparison: {names}" / true', description: "The table caption for screen readers, and the marks legend in the footer." },
      ],
    },
  ],
  handles: [
    "Is a real table with a caption, a column header per plan, a row header per feature and a row group per area, so screen readers can move by row and column; explicit roles keep that when the grid restacks.",
    "Never scrolls the page sideways: when the plans do not fit, the table scrolls inside its own focusable box, the feature column sticks to the start with a soft edge, and the plan names stick to the top of the box.",
    "Below 36rem each feature takes its own line above the plan values, so two or three plans read at 390px without scrolling.",
    "Prices roll only the digits that change when the period switches; the unit line settles in place, and the new period is announced once.",
    "The chosen column tints and a rail glides to it from the column it left; the button says Selected and the choice is announced.",
    "Folding a group or switching to differences folds rows on the kit fold, with no layout jump; the feature count rolls and the result is announced.",
    "Reads included, partial and not included as words; a note prints under its mark instead of hiding in a tooltip.",
  ],
  states: [
    { state: "Change period", moves: "Changed price digits roll; the period note and unit rise into place", timing: "420ms roll, 180ms text" },
    { state: "Select a plan", moves: "Column tint fades; the rail glides and stretches from the last column", timing: "180ms tint, glide spring (410ms)" },
    { state: "Fold a group", moves: "Rows close on grid rows; the chevron turns", timing: "120ms close, 410ms open" },
    { state: "Show differences only", moves: "Matching rows and empty groups fold away; the count rolls", timing: "120ms close, 420ms roll" },
    { state: "Scroll", moves: "Plan names stick; in a scroll box the feature column sticks and casts an edge", timing: "none" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "pricing-plans", title: "Pricing", note: "Plan cards above, this table below for the detail." },
    { slug: "billing-toggle", title: "Billing Toggle", note: "The period switch it uses, for prices elsewhere on the page." },
    { slug: "comparison-table", title: "Comparison Table", note: "Your product against alternatives instead of your own tiers." },
  ],
  notes: [
    {
      title: "Plan Comparison or Pricing compare",
      paragraphs: [
        "The Pricing block's compare table is a reference under plan cards that already carry the prices and buttons. Plan Comparison is the place the decision happens: it owns the billing switch, the prices and the selection, so it fits an upgrade screen, a checkout step, or a pricing page without cards. With more than three plans, it scrolls inside its own box rather than shrinking columns.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Group headers are buttons with aria-expanded. The select buttons are toggle buttons (aria-pressed), and the chosen one reads \"Selected: Team\". Billing is the Billing Toggle radio group: arrow keys move and select. The scroll box is focusable so the keyboard can scroll it, and a polite status announces the period, the selection and the differences filter.",
      ],
    },
  ],
  whenToUse: ["People weigh two to five of your own plans and pick one in the table.", "Billing periods change the prices, and the differences are the reason to choose."],
  whenNotToUse: ["Your product against competitors: use [Comparison Table](/docs/comparison-table).", "Price depends on seats or usage: use [Pricing Calculator](/docs/pricing-calculator).", "Plans with only a few lines each: [Pricing](/docs/pricing-plans) cards say it faster."],
};

export default meta;
