import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "compare-page",
  title: "Compare Page",
  description:
    "An \"us vs them\" page. A feature-by-feature table against one or two alternatives, grouped by area, with your column tinted, a switch to show only the rows that differ, and a short note behind any cell that needs one. Then why teams switch, and how the migration works, step by step, with a call to action.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Alternative-to page", "Competitor comparison for sales", "Plan or edition comparison", "Migration landing page"],
  examples: [{ title: "Compare page", controls: [], registry: ["compare-page"] }],
  registry: ["compare-page"],
  props: [
    {
      rows: [
        { name: "columns", type: "{ name, ours? }[]", description: "Two or three. The column with ours is tinted." },
        { name: "groups", type: "{ name?, rows: { feature, values }[] }[]", description: "values in column order: true, false, \"partial\", a string, or { value, note }. A note puts a dotted underline on the cell with a tooltip on hover and focus." },
        { name: "differencesToggle", type: "boolean", default: "true", description: "\"Only differences\" hides rows that read the same in every column; the count is announced." },
        { name: "footnote", type: "ReactNode", description: "Under the table: when and against what you compared." },
        { name: "reasons / reasonsTitle", type: "{ title, description }[] / ReactNode", default: "\"Why teams switch\"", description: "Numbered cards, 1 to 4 across by container width." },
        { name: "migration / migrationTitle", type: "{ title, description? }[] / ReactNode", default: "\"How the move works\"", description: "Steps on a rail beside the title and actions." },
        { name: "action / secondaryAction", type: "MarketingAction", description: "Buttons beside the migration steps." },
        { name: "eyebrow / title / lead", type: "ReactNode", description: "The section heading." },
      ],
    },
  ],
  handles: [
    "Reads included, not included and partly as words to screen readers; the marks are never the only signal.",
    "Groups rows under area headers (scope=colgroup) and names each row by its feature (scope=row).",
    "Scrolls the table sideways inside its own focusable frame on a phone, never the page.",
    "Puts cell notes behind a real button, so they open on focus as well as hover, and reads them as part of the cell.",
    "Shows a quiet message when \"Only differences\" leaves nothing.",
  ],
  states: [
    { state: "Only differences on", moves: "Matching rows and empty groups drop out", timing: "instant, count announced" },
    { state: "Note cell, hover or focus", moves: "Tooltip above the cell", timing: "300ms hover delay, instant on focus" },
  ],
  worksWith: [
    { slug: "pricing-plans", title: "Pricing", note: "Link the pricing rows to your plans." },
    { slug: "case-studies", title: "Case Studies", note: "Stories from teams that switched." },
    { slug: "cta-section", title: "CTA Section", note: "Close the page with one action." },
  ],
  notes: [
    {
      title: "Fair comparisons",
      paragraphs: [
        "Name a competitor only where comparative advertising is allowed and your claims are current and checkable; say when you checked in the footnote. Rows where you lose make the rest believable.",
      ],
    },
  ],
  whenToUse: ["Buyers arrive searching for an alternative to a known product.", "Sales needs one link that answers \"how are you different?\"."],
  whenNotToUse: ["Comparing your own plans with prices: use the pricing compare table.", "More than three columns: the table stops being readable on a phone."],
};

export default meta;
