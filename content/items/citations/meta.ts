import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "citations",
  title: "Citations",
  description: "Citations for an AI answer, from inline [n] chips that preview what they quote, with the matched passage marked, to a numbered, collapsible list that scrolls to and flashes its chip. They work while the answer streams, and the final answer reads without JavaScript.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Citations",
      controls: [
        "Stream it"
      ],
      registry: [
        "citations"
      ],
    }
  ],
  registry: [
    "citations"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The answer. Blank lines make paragraphs, \"- \" lines a list, **bold** and `code` work, and [1] or [1, 3] cite sources (1-based). It may grow while streaming."
        },
        {
          name: "sources",
          type: "CitationSource[]",
          description: "{ id, title, kind?, url?, file?, page?, quote?, match? }. Sources that point at the same URL or file page merge, and the numbers in the text follow."
        },
        {
          name: "status",
          type: "\"streaming\" | \"done\"",
          default: "\"done\"",
          description: "Streaming: a chip plays its short arrival as it shows up, a citation still being typed stays hidden, and the sources list stays folded until the answer is done."
        },
        {
          name: "defaultOpen",
          type: "boolean",
          default: "true",
          description: "Whether the sources list starts open."
        },
        {
          name: "onOpenSource",
          type: "(source) => void",
          description: "Enter or a click on a chip, and the card's Open action. Without it a source with a URL opens in a new tab."
        },
        {
          name: "Parts",
          type: "-",
          description: "CitedText (the answer with chips), CitationChip, CitationCard and CitationSources can be used alone, for example inside the AI Answer item. sourceFromKnowledge and sourceFromExtract turn a Knowledge Sources row or a Document Extract page into a citable source."
        },
        {
          name: "Glyphs",
          type: "-",
          description: "Web, file, note and code glyphs of our own, chosen by kind. No logos, so a source never looks like an endorsement."
        }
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
        "- Each chip is a button named “Source 2: title”. Focusing it with the keyboard opens its card at once; Esc closes it; Enter opens the source.",
        "- The card describes the chip (aria-describedby) and is not the only way to anything: every source is in the list, with its link.",
        "- The sources list is an ordered list behind a disclosure button (aria-expanded) that folds and opens on the glide spring; folded, it shows a small stack of the first source glyphs; “Show source n in the answer” scrolls to the chip and flashes it, without a flash under reduced motion (the ring just stays for a moment).",
        "- Reduced motion removes the chip arrival and the smooth scroll. Without JavaScript the finished answer shows its chips and the open list."
      ]
    }
  ],
  whenToUse: [
    "[n] citation chips and a sources list, with a source preview, for an answer that cites [1], [2] in its text.",
    "Letting people check a claim: the card quotes the passage with the matched words marked."
  ],
  whenNotToUse: [
    "An answer where each sentence is tied to its passage: use [Grounded Answer](/docs/grounded-answer).",
    "A short answer with a plain list of sources: use [AI Answer](/docs/ai-answer)."
  ]
};

export default meta;
