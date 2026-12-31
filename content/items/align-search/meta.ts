import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "align-search",
  title: "Align Search",
  description:
    "A search field with its results under it, where every result slides sideways until the letters you typed stand in one column, right under where you typed them. You read down the column instead of hunting for the match in each line.",
  section: "Components",
  category: "Forms",
  usedFor: ["Finding a stop, a person or a part whose name you half remember", "Lists where many names share a word", "Picking one thing, or adding what is missing"],
  examples: [
    { title: "Align Search", controls: [], registry: ["align-search"] },
    { title: "Add what is missing", controls: [], registry: ["align-search"] },
    { title: "Results from a server", controls: ["Directory"], registry: ["align-search"] },
  ],
  registry: ["align-search"],
  props: [
    {
      title: "AlignSearch",
      rows: [
        { name: "options", type: "{ id, label, detail?, disabled? }[]", default: "required", description: "What can be found. detail is a few quiet words at the far end." },
        { name: "label / placeholder", type: "string / string", default: "required / -", description: "What is looked for: written in front of the typed letters, and the field’s name." },
        { name: "value / defaultValue / onValueChange", type: "string | null / string | null / (id, option) => void", description: "The chosen option. It keeps its tick while you search on." },
        { name: "query / defaultQuery / onQueryChange", type: "string / string / (query) => void", description: "The typed text." },
        { name: "filter", type: "boolean", default: "true", description: "false when the options already come from a search: all are shown, in their order." },
        { name: "limit", type: "number", default: "6", description: "Most rows to show. The rest is counted under the list." },
        { name: "loading / error / emptyText", type: "boolean / ReactNode / ReactNode", default: "false / - / \"Nothing has these letters\"", description: "For a remote search, and when nothing matches." },
        { name: "onCreate / createLabel", type: "(label) => void / string", default: "- / \"Add\"", description: "Offers to add the typed text while no option has exactly that name." },
        { name: "column", type: "number", default: "0.34", description: "Where the column stands, as a share of the width." },
      ],
    },
  ],
  handles: [
    "Capitals and accents do not matter: “creme” finds “Crème”, and “linh d” finds “Linh Đặng”.",
    "Names that start with the letters come first, then names with a word that does, then the rest in your order.",
    "A name too long for its row fades out at the edge; the match itself is always in view.",
    "The highlighted row stays on the same option when the list changes around it.",
  ],
  states: [
    { state: "Typing", moves: "Names slide until the match is in the column; rows change places", timing: "410ms, 18ms apart" },
    { state: "The column", moves: "Grows as wide as the typed letters", timing: "180ms" },
    { state: "Searching", moves: "A spinner in place of the glass; old results stay", timing: "until answered" },
    { state: "Reduced motion", moves: "Everything is in place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "autocomplete", title: "Autocomplete", note: "When the typed text itself is the value." },
    { slug: "command-menu", title: "Command Menu", note: "When the results are things to do." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A combobox with its list always open: focus stays in the field, arrow keys move through the results, Enter picks and Escape clears. How many were found is read out.",
        "Where the match stands is a help for the eye only; every result is read as its whole name.",
      ],
    },
  ],
  whenToUse: ["The letters people type are often in the middle of a name.", "The list has room of its own on the page or in a panel."],
  whenNotToUse: ["The results open over a form: use [Combobox](/docs/combobox).", "Results have pictures or several lines: a normal list reads better."],
};

export default meta;
