import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "typed-search-demo",
  title: "Typed Search Demo",
  description: "Shows what your search finds by running it: sample queries type themselves one after another and the results underneath change with each. Focus the field and the demo hands over; it becomes a real search over every sample result.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Search product landing page", "Knowledge base hero", "AI assistant demo", "Feature section"],
  examples: [{ title: "Typed Search Demo", controls: ["Results", "Rows Cards"], registry: ["typed-search-demo"] }],
  registry: ["typed-search-demo"],
  props: [
    {
      rows: [
        { name: "queries", type: "{ query, results }[]", description: "The sample queries in typing order, each with what it finds. The first one is on show from the first render." },
        { name: "renderResult", type: "(item, index) => ReactNode", default: "row", description: "Draws one result. The built-in row has an icon, a title and a meta line." },
        { name: "resultText / resultKey", type: "(item) => string", default: "title + meta / id", description: "The text a typed query is matched against (every word as a word start), and a stable key." },
        { name: "label / placeholder", type: "string", default: "\"Search\"", description: "The field's accessible name, and the placeholder once the visitor clears it." },
        { name: "hold", type: "number", default: "1800", description: "How long a finished query stays before it is deleted, in ms." },
        { name: "empty", type: "ReactNode", description: "Shown when the visitor's own query finds nothing." },
        { name: "onQueryChange", type: "(query, \"sample\" | \"typed\") => void", description: "Every query on show, so a later section can pick it up." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the demo on the current query." },
        { name: "trailing", type: "ReactNode", description: "Something at the end of the field, such as a shortcut hint." },
        { name: "resultsClassName", type: "string", description: "Layout of the results: a column of rows by default, or your grid." },
      ],
    },
  ],
  handles: [
    "Types each sample query, holds it, deletes it and moves to the next, with the results changing as each query lands.",
    "Stops for good the moment the visitor focuses or types; from then on the field filters every sample result by word starts.",
    "Holds while off screen or in a hidden tab, and has a visible Pause button while it runs.",
    "Shows the first query and its results, still, on the server and under reduced motion.",
    "Reports each query through onQueryChange, so the next section can carry it on.",
  ],
  states: [
    { state: "First render", moves: "The first query and its results, nothing playing", timing: "none" },
    { state: "A query lands", moves: "Its results rise in one row after another", timing: "180ms each, 40ms apart, ease out" },
    { state: "Deleting", moves: "The previous results stay until the next query lands", timing: "none" },
    { state: "Focus or Pause", moves: "The demo stops; typing filters the samples", timing: "at once" },
    { state: "Reduced motion", moves: "The first query and its results, still", timing: "none" },
  ],
  worksWith: [
    { slug: "typewriter", title: "Typewriter", note: "The typing under the field." },
    { slug: "search-results", title: "Search Results", note: "The real results page once the visitor signs up." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a real labelled search input. While the demo runs, its description says the searches are samples and stop on focus.",
        "A visible Pause button is there while it types, since it moves for longer than five seconds.",
        "Result changes are announced politely only after the visitor starts typing, so the demo never talks over the page.",
      ],
    },
  ],
  whenToUse: [
    "A landing section that proves a search is good by running a few searches in front of the visitor.",
    "A hero where the visitor can take over the search, with the query passed on to a later section.",
  ],
  whenNotToUse: [
    "A working search page with filters and paging: use [Search Results](/docs/search-results).",
    "A headline with one changing word: use [Word Rotate](/docs/word-rotate).",
  ],
};

export default meta;
