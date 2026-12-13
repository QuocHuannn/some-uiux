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
