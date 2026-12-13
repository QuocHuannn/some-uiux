import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grounded-answer",
  title: "Grounded Answer",
  description: "An AI answer wired to its sources. Markers link each sentence to the source behind it, a card previews the source, a click unfolds the quoted passage, and a line says how much of the answer is backed.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Grounded Answer",
      controls: [
        "Stream tokens",
        "Stream whole sentences"
      ],
      registry: [
        "grounded-answer"
      ],
    }
  ],
  registry: [
    "grounded-answer"
  ],
  props: [
    {
      rows: [
        {
          name: "sentences",
          type: "GroundedSentence[]",
          description: "{ id, text, cites?: { source, quote? }[], paragraph? }. Append and grow them while streaming; markers appear once a sentence is complete."
        },
        {
          name: "sources",
          type: "GroundedSource[]",
          description: "{ id, title, url?, site?, date?, snippet? }. Numbered in order of first citation."
        },
        {
          name: "status",
          type: "\"streaming\" | \"done\"",
          default: "\"done\"",
          description: "Streaming shows a caret glued to the last word and says “backed so far”. While streaming, words that land resolve in one after another from a light blur, and the answer grows on a spring, so the chips and the coverage line under it glide instead of jumping, even when a whole sentence lands at once."
        },
        {
          name: "question",
          type: "ReactNode",
          description: "Shown above the answer."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "sm sets the answer in 13.5px for a side panel or a card, with smaller chips and quote."
        },
        {
          name: "onOpenSource",
          type: "(source) => void",
          description: "When a source chip is opened."
        },
        {
          name: "defaultOpen",
          type: "{ sentence, source }",
          description: "Start with one citation open: its quote unfolded and its sentence and source lit."
        },
        {
          name: "Interactions",
          type: "-",
          description: "Hover or focus a marker: its sentence and source light up and a card previews the source. Click it: the quoted passage unfolds under the paragraph with the shared words marked. Hover a source chip: every sentence it backs lights up."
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
        "- Markers are buttons named “Source 2: title, show the quote”, with aria-expanded; the preview card is their description.",
        "- Highlights follow focus as well as the pointer, so keyboard users get the same links between sentences and sources.",
        "- The coverage line is announced when the answer is done, not on every streamed word."
      ]
    }
  ],
  whenToUse: [
    "A chat answer with its sources: support, research, policy or anything people must be able to check.",
    "Showing which sentences are backed, and by which passage, as the answer streams."
  ],
  whenNotToUse: [
    "A short answer with a list of sources: use [AI Answer](/docs/ai-answer).",
    "Search results across many pages: use [Search Results](/docs/search-results)."
  ]
};

export default meta;
