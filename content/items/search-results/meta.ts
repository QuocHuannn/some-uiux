import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "search-results",
  title: "Search Results",
  description: "A search results page: the query, how many results and how fast, facets by type with counts, highlighted matches with breadcrumbs, keyboard moves, suggestions when nothing matches, and pages.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Docs search page",
    "Site-wide search",
    "Faceted results",
    "No-results suggestions"
  ],
  examples: [
    {
      title: "Search Results",
      controls: [],
      registry: [
        "search-results"
      ],
    }
  ],
  registry: [
    "search-results"
  ],
  props: [
    {
      rows: [
        {
          name: "query / onQueryChange",
          type: "string / (q) => void",
          description: "The search box (controlled)."
        },
        {
          name: "results",
          type: "SearchResult[]",
          description: "{ id, type, title, excerpt?, href?, crumbs? }, best first. Matches of the query are highlighted; long excerpts are cut around the first match."
        },
        {
          name: "types",
          type: "{ value, label }[]",
          default: "docs, blog, changelog",
          description: "Facets, with counts."
        },
        {
          name: "type / onTypeChange",
          type: "string",
          default: "\"all\"",
          description: "The facet (controlled or not)."
        },
        {
          name: "timeMs / loading",
          type: "number / boolean",
          description: "For “12 results in 18 ms”, or Searching…"
        },
        {
          name: "pageSize",
          type: "number",
          default: "8",
          description: "Results per page."
        },
        {
          name: "suggestions",
          type: "string[]",
          default: "[]",
          description: "Offered when nothing matches."
        },
        {
          name: "onSelect",
          type: "(result) => void",
          description: "For results without href, or to track clicks."
        }
      ]
    }
  ],
  handles: [
    "Renders a controlled query box, with query and onQueryChange, and a results list you pass in, best match first.",
    "Prints a status line such as \"12 results in 18 ms\" from timeMs, or Searching when loading is set, as a live region.",
    "Adds type facets for docs, blog and changelog with their counts, and disables a facet that has no results.",
    "Highlights matches in the title and in an excerpt cut to a window around the first match, and shows crumbs like Docs > Agents above each title.",
    "Moves by keyboard: Down from the box into the list, Up and Down between results, and Escape back to the box.",
    "Shows suggestions as chips when nothing matches, and pages the results with Pagination at the pageSize of 8."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The box paints with a hint line before any query",
      timing: "none"
    },
    {
      state: "Typing",
      moves: "The list, facets and count update at once and the page resets to 1",
      timing: "none"
    },
    {
      state: "Result hover or focus",
      moves: "The row background shifts",
      timing: "120ms, ease out"
    },
    {
      state: "Suggestion chip hover",
      moves: "The chip background shifts",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Colour changes land at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "pagination",
      title: "Pagination",
      note: "Installed with it. It pages the filtered results at the bottom."
    },
    {
      slug: "toggle-group",
      title: "Toggle group",
      note: "Installed with it. The facet chips are pressed-state Toggles."
    },
    {
      slug: "command-menu",
      title: "Command menu",
      note: "Pairs with it: the menu answers fast lookups and this page takes the full query."
    }
  ],
  notes: [],
  whenToUse: [
    "A full search page across docs, blog and changelog, with facets and pages.",
    "Showing why each result matched, with highlights and breadcrumbs."
  ],
  whenNotToUse: [
    "Quick jumps from anywhere with the keyboard: use [Command Menu](/docs/command-menu).",
    "Picking one value in a form: use [Combobox](/docs/combobox)."
  ]
};

export default meta;
