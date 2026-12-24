/** Shape of `content/items/<slug>/meta.ts` (default export). */

export interface PropRow {
  name: string;
  type: string;
  /** Omitted when the original shows "-". */
  default?: string;
  description: string;
}

export interface PropTable {
  /** Heading the table sits under (an example title), when the page has more than one table. */
  title?: string;
  rows: PropRow[];
}

export interface ExampleMeta {
  /** Card title; also the file suffix in `examples/<n>-<kebab>.tsx`. */
  title: string;
  /** Labels of the demo controls shown beside the preview (a label line, then its options line, in order). */
  controls: string[];
  /** Registry item(s) this example installs; `registry[0]` feeds the install command. */
  registry: string[];
}

export interface StateRow {
  state: string;
  moves: string;
  timing: string;
}

export interface WorksWith {
  slug: string;
  title: string;
  note: string;
}

export interface ItemMeta {
  slug: string;
  title: string;
  description: string;
  /** Sidebar section: Docs (prose and guide pages, no install), Components, Blocks, Flows, Templates, or Unlisted (hidden pages). */
  section: string;
  /** Sidebar category inside the section ("Actions", "Runs & traces", ...). Empty for Docs. */
  category: string;
  /** Other registry items that share this page (variants that build on the main item). */
  variants?: { title: string; description: string }[];
  usedFor: string[];
  examples: ExampleMeta[];
  /** Registry item names installed by the page, main item first. */
  registry: string[];
  props: PropTable[];
  handles: string[];
  states: StateRow[];
  worksWith: WorksWith[];
  /** Extra prose sections the original has (Usage, Motion and accessibility, ...). */
  notes: { title: string; paragraphs: string[] }[];
  whenToUse: string[];
  whenNotToUse: string[];
}

/** What an item looks like, for putting items together: content/style-tags.ts. */
export type StyleFamily = "clean" | "glow" | "instrument" | "retro-tech" | "editorial" | "game" | "ink";
export type StyleEnergy = "quiet" | "lively" | "showpiece";
export type StyleHue = "violet-blue" | "green" | "warm" | "mono" | "multi";
export type StyleSlot =
  | "page"
  | "shell"
  | "nav"
  | "hero"
  | "background"
  | "text-accent"
  | "logos"
  | "features"
  | "showcase"
  | "stats"
  | "social-proof"
  | "pricing"
  | "compare"
  | "faq"
  | "cta"
  | "newsletter"
  | "footer"
  | "auth"
  | "blog"
  | "docs"
  | "changelog"
  | "contact"
  | "team"
  | "legal"
  | "error"
  | "commerce"
  | "learning"
  | "community";

export interface StyleTag {
  /** `neutral` reads the theme and fits any style; `signature` has a look of its own. */
  role: "neutral" | "signature";
  /** The one or two styles a signature item belongs to. Required on signature items. */
  family?: [StyleFamily] | [StyleFamily, StyleFamily];
  /** How loud it is on a page. Required on signature items. */
  energy?: StyleEnergy;
  /** The colours it keeps under every preset. Required where STYLE_MEASURES says `fixed`. */
  hue?: StyleHue;
  /** Set when the item only looks right in one mode. */
  modeLock?: "light" | "dark";
  /** Set when the look needs a picture behind or inside it (frosted glass). */
  needsPhoto?: true;
  /** Where it goes on a page. Required on templates and on marketing, layout, background and text items. */
  slot?: StyleSlot[];
  note?: string;
}

/** Measured from the item's sources by scripts/gen-style-tags.mjs. */
export interface StyleMeasure {
  themable: "full" | "accent" | "fixed";
  shape: "token" | "fixed";
}
