import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "comparison-table",
  title: "Comparison Table",
  description:
    "An us-versus-them table for an alternatives page or the foot of pricing. Your column sits on one tinted band from header to call to action, the frosted header sticks while the rows scroll, sections fold, a switch keeps only the rows that differ, and your checks draw in down the column the first time it comes into view. On phones it shows your column beside one alternative picked above, so it never scrolls sideways.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Alternatives or \"vs\" page", "The comparison section under pricing", "A sales one-pager against the incumbent", "Migration landing page"],
  examples: [
    { title: "Comparison table", controls: ["Height", "Page Capped", "Columns", "Four Two"], registry: ["comparison-table"] },
    { title: "Against one alternative", controls: ["Rows", "All rows Differences", "Legend", "Show Hide"], registry: ["comparison-table"] },
  ],
  registry: ["comparison-table"],
  props: [
    {
      title: "ComparisonTable",
      rows: [
        { name: "columns", type: "ComparisonColumn[]", description: "{ id, name, caption?, highlight? }. Mark yours with highlight: it gets the band, filled checks and the call to action, and stays on screen on phones. Two to five columns." },
        { name: "sections", type: "ComparisonSection[]", description: "{ id, title, rows, defaultOpen? }. A row is { id, feature, hint?, values } with a value per column id: true, false, \"partial\", a string, or { value, note }." },
        { name: "differencesOnly / defaultDifferencesOnly / onDifferencesOnlyChange", type: "boolean", default: "false", description: "Hides rows where every visible column reads the same (on phones: yours and the picked one)." },
        { name: "compareWith / onCompareWithChange", type: "string", default: "the first alternative", description: "The alternative beside yours on phones." },
        { name: "collapsible", type: "boolean", default: "true", description: "Section headers fold their rows." },
        { name: "cta", type: "{ label, href?, onClick?, doneLabel? }", description: "A button at the foot of your column; a link when it has only href. doneLabel settles in after a click." },
        { name: "stickyTop", type: "number", default: "0", description: "Offset of the sticky header under a fixed site header, px." },
        { name: "maxHeight", type: "number | string", description: "Caps the table and scrolls it inside the block, header pinned to the top of the box. For a panel or a short page." },
        { name: "stackBelow", type: "number", default: "640", description: "Block width, px, below which your column shows beside one alternative." },
        { name: "title / description / footnote", type: "ReactNode", default: '"How we compare"', description: "Heading, lead, and a muted line under the table (when and against what you compared)." },
        { name: "caption / legend", type: "string / boolean", default: '"Feature comparison: {names}" / true', description: "The table caption for screen readers, and the marks legend under the feature column." },
      ],
    },
  ],
  handles: [
    "Is a real table with a caption, a column header per product, a row header per feature and a row group per section; explicit roles keep the semantics on the grid layout.",
    "Columns are fractions, so it never scrolls sideways; below stackBelow it compares your column with one alternative and the picker swaps it with a small pop.",
    "Keeps your column on one unbroken band, through section headers, to the call to action.",
    "Reads included, partial and not included as words, with a legend in shapes and words; a note prints under its mark.",
    "Folding a section or keeping only differences folds the rows without a jump; the result is announced.",
    "Draws your checks in once, staggered down the column, only if the table enters the view after load, so nothing flashes on a table already on screen.",
  ],
  states: [
    { state: "Enters the view", moves: "Your checks draw in, 35ms apart down the column", timing: "520ms, ease out" },
    { state: "Fold a section", moves: "Rows close on grid rows; the chevron turns", timing: "120ms close, 410ms open" },
    { state: "Only differences", moves: "Matching rows and empty sections fold away", timing: "120ms close, 410ms open" },
    { state: "Pick an alternative (phone)", moves: "Its header and marks pop in; the picker thumb glides", timing: "180ms pop, glide spring" },
    { state: "Call to action", moves: "The label rises into its done text with a drawn check", timing: "180ms" },
    { state: "Reduced motion", moves: "Marks show at once; folds and swaps are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "compare-page", title: "Compare Page", note: "A whole alternatives page with reasons and migration steps." },
    { slug: "plan-comparison", title: "Plan Comparison", note: "Your own tiers, with prices and selection." },
    { slug: "cta-section", title: "CTA Section", note: "Close the page with one action." },
  ],
  notes: [
    {
      title: "Comparison Table or Compare Page",
      paragraphs: [
        "Compare Page is a full page: heading, a two or three column table, why teams switch and how the move works. Comparison Table is just the table section, for any page: up to five columns, sections that fold, a picker on phones, a sticky or capped header and a call to action in your column.",
        "Name competitors only where comparative advertising is allowed and your claims are checkable, and say when you checked in the footnote. Rows where you lose make the rest believable.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Section headers are buttons with aria-expanded. The differences switch is a role=switch control, and a polite status says how many rows remain. On phones the picker is a radio group (arrow keys). A capped table scrolls inside a focusable region.",
      ],
    },
  ],
  whenToUse: ["Buyers compare you with known alternatives, feature by feature.", "Three to five columns with grouped rows, on a marketing page."],
  whenNotToUse: ["Your own pricing tiers: use [Plan Comparison](/docs/plan-comparison).", "Large, sortable datasets: use [Data Grid](/docs/data-grid)."],
};

export default meta;
