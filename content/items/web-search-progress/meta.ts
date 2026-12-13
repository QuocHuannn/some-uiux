import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "web-search-progress",
  "title": "Web Search Progress",
  "description": "What a search-backed answer is doing while it looks things up: the queries it runs, a live count of sources found and read, each source as it arrives with a monogram instead of a favicon, then a one-line summary that folds open.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Search-backed answers",
    "Showing which sources a reply read",
    "Making a slow search feel alive"
  ],
  "examples": [
    {
      "title": "Web Search Progress",
      "controls": [],
      "registry": [
        "web-search-progress",
        "markdown-stream"
      ],
    }
  ],
  "registry": [
    "web-search-progress"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "phase",
          "type": "\"searching\" | \"reading\" | \"done\"",
          "description": "Sets the headline; done folds the panel (uncontrolled)."
        },
        {
          "name": "queries",
          "type": "SearchQuery[]",
          "description": "{ id, text, results? } shown as chips."
        },
        {
          "name": "sources",
          "type": "SearchSource[]",
          "description": "{ id, title, url, status: found | reading | read | skipped, note? }."
        },
        {
          "name": "elapsedMs",
          "type": "number",
          "description": "Shown once done: \"3 queries · 9s\"."
        },
        {
          "name": "open / defaultOpen / onOpenChange",
          "type": "boolean / boolean / (open) => void",
          "description": "Control the fold, or let it open while working and fold when done."
        },
        {
          "name": "visible",
          "type": "number",
          "default": "6",
          "description": "Sources before Show all."
        }
      ]
    }
  ],
  "handles": [
    "Says what is happening now: Searching 3 queries, Reading 4 of 7 sources, Read 6 sources.",
    "Adds query chips with result counts and sources as they arrive, each with a status mark.",
    "Uses a letter monogram for each site, so no third-party favicons load.",
    "Folds into one line when the search is done; the header opens it again."
  ],
  "states": [
    {
      "state": "Working headline",
      "moves": "A light band sweeps across it",
      "timing": "1.8s loop"
    },
    {
      "state": "Reading a source",
      "moves": "A dot breathes",
      "timing": "1.2s loop"
    },
    {
      "state": "Fold",
      "moves": "Height eases",
      "timing": "280ms"
    },
    {
      "state": "Reduced motion",
      "moves": "No sweep or breathing, instant fold",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "thinking-state",
      "title": "Thinking State",
      "note": "When search is one of many steps; this block is search alone."
    },
    {
      "slug": "citations",
      "title": "Citations",
      "note": "Link the answer's [1] markers to the sources read."
    },
    {
      "slug": "markdown-stream",
      "title": "Markdown Stream",
      "note": "The answer under it."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "- The header is a disclosure button with aria-expanded.",
        "- Only phase changes are announced, not each source.",
        "- Each source link says its site, its status and that it opens in a new tab."
      ]
    }
  ],
  "whenToUse": [
    "Any reply that searches the web before it answers."
  ],
  "whenNotToUse": [
    "A deep-research plan with many sections: use [Research Report](/docs/research-report)."
  ]
};

export default meta;
