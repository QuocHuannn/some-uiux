import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "baseline-status",
  title: "Baseline Status",
  description:
    "How safe a web platform feature is to use, for docs: the Baseline tier (widely available, newly available, limited or no data) with since when, on a pill or a card that explains the tier. It can test the reader's own browser and say whether it supports the feature. Data from props; nothing is fetched.",
  section: "Blocks",
  category: "Data display",
  usedFor: [
    "Component and API docs that should say which platform features they rely on and how widely those work",
    "A sidebar card on a guide that uses a new CSS or DOM feature, with a live check of the reader's browser",
    "Changelogs and migration notes that move a feature from 'needs a fallback' to 'safe to use'",
  ],
  examples: [
    { title: "Baseline status", controls: ["Size", "Small Medium", "Show", "Glyph only Test this browser"], registry: ["baseline-status", "segmented-control", "switch"] },
    { title: "Docs sidebar card", controls: [], registry: ["baseline-status"] },
  ],
  registry: ["baseline-status"],
  props: [
    {
      rows: [
        { name: "status", type: "\"widely\" | \"newly\" | \"limited\" | \"unknown\"", description: "The Baseline tier, from the web-features data set or your own records." },
        { name: "since", type: "string | number", description: "When it reached that tier (\"Aug 2025\" or 2025). Ignored for limited and no data." },
        { name: "feature", type: "string", description: "The feature's name, used in the card and in the browser check (\"the Popover API\")." },
        { name: "check", type: "KnownFeature | FeatureCheck", description: "Test the reader's browser: one of the built-in ids (FEATURE_CHECKS) or `{ css: [prop, value] }`, `{ selector }` or `{ test }`. No row without it." },
        { name: "variant", type: "\"pill\" | \"card\"", default: "\"pill\"", description: "A pill for tables and inline use; a card that adds the name and what the tier means." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "Pill height and type size." },
        { name: "iconOnly", type: "boolean", default: "false", description: "Pill shows only the glyph, named by the full label (also a tooltip on hover)." },
        { name: "footer", type: "ReactNode", description: "Card only: a note or a link under the explanation." },
      ],
    },
  ],
  handles: [
    "Four tiers with their own glyphs and colours (a double tick, a tick with a spark, a broken tick, a dash), so the tier reads without colour",
    "Screen readers hear \"Baseline: Newly available\" with the date; glyph-only pills are named by the full label",
    "The browser test is real feature detection (CSS.supports, a parsed rule, an API check), never a user-agent guess",
    "The test runs after hydration through useSyncExternalStore, and its row keeps its space until then, so nothing jumps",
    "No network request and no third-party marks: you pass the data, and the glyphs are the kit's own",
  ],
  states: [
    { state: "Widely available", moves: "Green double tick, since date", timing: "static" },
    { state: "Newly available", moves: "Blue tick with a spark, since date", timing: "static" },
    { state: "Limited", moves: "Amber broken tick, no date", timing: "static" },
    { state: "No data", moves: "Muted dash", timing: "static" },
    { state: "Browser check", moves: "Invisible row, then supported or not", timing: "after hydration" },
  ],
  worksWith: [
    { slug: "package-info", title: "Package Info", note: "Version, size and licence of a package beside its platform needs." },
    { slug: "code-block", title: "Code Block", note: "The snippet that uses the feature." },
    { slug: "description-list", title: "Description List", note: "A spec sheet with several tiers in a row." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The tier is text, not only colour: each tier has its own glyph and its own words, and every colour pair meets contrast in both themes. The words start with a hidden \"Baseline:\" so a screen reader knows what the label refers to. The browser check is plain text that appears once the test has run.",
      ],
    },
    {
      title: "Keep the data current",
      paragraphs: [
        "Tiers move over time: a newly available feature becomes widely available about 30 months later. Pass the values from the web-features package at build time, or update them with your docs, and say how fresh they are.",
      ],
    },
  ],
  whenToUse: ["Docs that depend on newer web platform features and should say plainly how safe each one is."],
  whenNotToUse: [
    "A product or service health status: use [Service Status](/docs/ai-service-status) or [Status Dot](/docs/status-dot).",
    "Version and install facts about a package: use [Package Info](/docs/package-info).",
  ],
};

export default meta;
