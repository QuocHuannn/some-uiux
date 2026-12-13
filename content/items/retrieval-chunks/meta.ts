import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "retrieval-chunks",
  title: "Retrieval Chunks",
  description: "What retrieval found for a query, before the answer is written: ranked passages with their document, place and score, the query's words marked, and the passages under the threshold folded away as not used.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: [],
  examples: [
    {
      title: "Retrieval Chunks",
      controls: ["Threshold", "0.50 0.70", "Run the search"],
      registry: ["retrieval-chunks"],
    }
  ],
  registry: ["retrieval-chunks"],
  props: [
    {
      rows: [
        { name: "query", type: "string", description: "What was searched for. Its words (three letters or more, no stop words) are marked in the passages." },
        { name: "chunks", type: "RetrievalChunk[]", description: "{ id, source, locator?, score, text, href? }, in any order: they are ranked by score. Append them as they arrive while searching." },
        { name: "status", type: "\"searching\" | \"done\"", default: "\"done\"", description: "Searching shows a live dot and a running count, with placeholders until the first passage clears the threshold." },
        { name: "threshold", type: "number", default: "0.5", description: "Passages under it go behind “N below 0.50, not used”." },
        { name: "highlight", type: "boolean", default: "true", description: "Mark the query's words in the passages." },
        { name: "onOpenChunk", type: "(chunk) => void", description: "A click on a passage's source. Without it, a passage with href links to it in a new tab." },
        { name: "title", type: "ReactNode", description: "Heading above the query." },
        { name: "Helpers", type: "-", description: "queryTerms(query) and markTerms(text, terms) are exported for your own lists." }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Passages are ordered lists (used, then not used). Each score is a meter with its value as text (“0.84 of 1.00”).",
        "- The summary is announced once the search is done, not on every arrival; the section is aria-busy while searching.",
        "- “Show more” appears only when a passage is cut, and is a disclosure button. Reduced motion drops the arrival rise and the pulsing dot."
      ]
    }
  ],
  whenToUse: [
    "Showing which passages a RAG answer was built from, with how relevant each one was.",
    "Debugging retrieval: what came back, what scored under the cut, and where each passage lives."
  ],
  whenNotToUse: [
    "The finished answer with its sources: use [Grounded Answer](/docs/grounded-answer) or [Citations](/docs/citations).",
    "Managing the documents that get indexed: use [Knowledge Sources](/docs/knowledge-sources)."
  ]
};

export default meta;
