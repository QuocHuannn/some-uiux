import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "integrations-section",
  title: "Integrations Section",
  description:
    "What your product connects to, for a marketing page. Cards with a mark, name, category and a line of text, filtered by category chips; or a ring of connectors around your mark, with a soft pulse along each spoke and the pointed-at connector named below. Neutral monograms when there is no logo.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Integrations on a landing page", "Agent tools and data sources", "Works with section", "Partner directory teaser"],
  examples: [
    { title: "Integrations section", controls: [], registry: ["integrations-section"] },
    { title: "Hub", controls: ["Motion", "On Paused"], registry: ["integrations-section"] },
  ],
  registry: ["integrations-section"],
  props: [
    {
      rows: [
        { name: "integrations", type: "{ name, category?, description?, icon?, monogram?, badge?, href? }[]", description: "Names must be unique (they key the list). Without icon a monogram is drawn from the name. With href the whole card (or the hub node) is a link." },
        { name: "variant", type: "\"grid\" | \"hub\"", default: "\"grid\"", description: "grid: cards in 1, 2 or 3 columns by container width. hub: the heading beside a ring of up to 8 connectors (the rest are counted)." },
        { name: "filter", type: "boolean", default: "true with 2+ categories", description: "Grid: category chips with counts; the result count is announced." },
        { name: "hub", type: "ReactNode", default: "a diamond", description: "Hub: your mark in the middle." },
        { name: "action / note", type: "MarketingAction / ReactNode", description: "A link under the cards (grid) or a secondary button under the heading (hub), and a line under the cards or the ring." },
        { name: "paused", type: "boolean", default: "false", description: "Hub: keep the spokes still. They also stop offscreen, in a hidden tab and with reduced motion." },
        { name: "eyebrow / title / lead / align / spacing", type: "ReactNode / \"start\" | \"center\" / \"default\" | \"tight\"", default: "\"center\" / \"default\"", description: "The section heading and padding, as in the other marketing sections." },
      ],
    },
  ],
  handles: [
    "Builds the category chips from the items and filters the cards; the count is announced to screen readers.",
    "Places hub nodes on a ring sized by the ring's own width (container units), so it scales from phone to desktop.",
    "Lights the spoke of the connector under the pointer or focus and names it with its category and description below.",
    "Keeps monograms unique within the section (withUniqueMonograms): Data warehouse and Docs wiki do not both read DW.",
    "Exports IntegrationMark and monogramOf for the same mark elsewhere (a how-it-works visual, a settings list).",
  ],
  states: [
    { state: "Hub, idle", moves: "A dot travels out along each spoke in turn", timing: "3.2s loop, staggered" },
    { state: "Hub, offscreen / hidden tab / paused", moves: "The dots stop and fade out", timing: "none" },
    { state: "Reduced motion", moves: "Still spokes; pointing still lights them", timing: "0ms" },
    { state: "Grid card with href, hover", moves: "The surface shifts one step and the arrow darkens", timing: "120ms, ease out" },
  ],
  worksWith: [
    { slug: "logo-cloud", title: "Logo Cloud", note: "For a quiet row of logos without descriptions." },
    { slug: "feature-grid", title: "Feature Grid", note: "What the product does, before what it connects to." },
    { slug: "how-it-works", title: "How It Works", note: "Connect is usually step one; link the two sections." },
  ],
  notes: [
    {
      title: "Logos",
      paragraphs: [
        "Use a third-party logo only where its owner's brand guidelines allow it. The monogram tile keeps a section honest and consistent when you don't have permission or a clean mark.",
      ],
    },
  ],
  whenToUse: ["Six to twelve integrations with a line each, grouped by what they are for.", "A visual promise that one product sits at the centre of the user's tools (hub)."],
  whenNotToUse: ["A searchable catalogue with connect buttons inside the app: use an integrations directory.", "Customer logos: use [Logo Cloud](/docs/logo-cloud), and only for real customers."],
};

export default meta;
