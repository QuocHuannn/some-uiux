import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-answer",
  title: "AI Answer",
  description: "A streamed answer that shows its work: what the assistant searched, the sources it read, numbered citations that preview their source, and copy, regenerate, feedback and follow-ups.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Streamed answer card",
    "Cited search reply",
    "Answer with sources",
    "Collect thumbs feedback",
    "Offer follow-up questions"
  ],
  examples: [
    {
      title: "AI Answer",
      controls: [
        "Card",
        "Ask again"
      ],
      registry: [
        "ai-answer"
      ],
    }
  ],
  registry: [
    "ai-answer"
  ],
  props: [
    {
      rows: [
        {
          name: "Paragraphs",
          type: "blank line",
          description: "A blank line starts a new paragraph."
        },
        {
          name: "Lists",
          type: "\"- \" at line start",
          description: "Consecutive lines become one list."
        },
        {
          name: "Bold, code",
          type: "**bold** · code",
          description: "Unclosed markers while streaming are fine - they run to the end."
        },
        {
          name: "Citations",
          type: "[1] · [1, 3]",
          description: "1-based indexes into sources. A citation still being typed is hidden until it closes."
        },
        {
          name: "sourceTarget",
          type: "\"_blank\" | \"_self\"",
          default: "\"_blank\"",
          description: "Where source links open. \"_self\" for links into your own app."
        },
        {
          name: "onSourceClick",
          type: "(source, n) => void",
          description: "A source pill or a citation preview's link was followed, for click tracking."
        }
      ]
    },
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The answer. May grow while streaming; a text that no longer continues the old one starts over."
        },
        {
          name: "status",
          type: "\"thinking\" | \"streaming\" | \"done\" | \"stopped\" | \"error\"",
          default: "\"done\"",
          description: "Thinking shows placeholders and “Reading N sources”; streaming keeps the caret going."
        },
        {
          name: "sources",
          type: "AnswerSource[]",
          default: "[]",
          description: "{ title, site, url?, icon?, excerpt? }. Three fit the row, the rest fold into “+N more”."
        },
        {
          name: "steps",
          type: "AnswerStep[]",
          description: "{ label, state } - what the assistant did. Collapsed to one line, expandable."
        },
        {
          name: "question",
          type: "string",
          description: "Title above everything."
        },
        {
          name: "suggestions / onSuggestion",
          type: "string[] / (q) => void",
          description: "Follow-up questions shown once the answer is complete."
        },
        {
          name: "onRegenerate / onStop / onCopy",
          type: "callbacks",
          description: "Regenerate and copy after the answer; Stop while it is thinking or streaming."
        },
        {
          name: "onFeedback",
          type: "(rating, reason?) => void",
          description: "Good, or bad with one of feedbackReasons."
        },
        {
          name: "reveal / wordsPerSecond",
          type: "boolean / number",
          default: "true / 42",
          description: "Smooth word-by-word reveal; off under reduced motion."
        },
        {
          name: "card",
          type: "boolean",
          default: "true",
          description: "On its own card, or blended into the surrounding thread."
        },
        {
          name: "meta",
          type: "ReactNode",
          description: "Small text at the end of the action row, e.g. “Answered in 3.4s”."
        }
      ]
    }
  ],
  handles: [
    "Renders the text prop as paragraphs, dash lists, bold, inline code and numbered citations like [1] or [1, 3] that point at your sources.",
    "Reveals words at wordsPerSecond, 42 by default, and copes with half-streamed text by hiding an unfinished citation and closing an open bold or code span.",
    "Shows a preview card with the title, site and snippet when you hover or focus a citation, and Escape closes it.",
    "Moves through thinking, streaming, done, stopped and error through status, with a skeleton while thinking and a Stop button when you pass onStop.",
    "Lists what the assistant did as a collapsible steps list, and shows source pills before the text.",
    "Ends with Copy, Regenerate and thumbs, where a thumbs down asks \"What was wrong?\" with your feedbackReasons, and then follow-up suggestions."
  ],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The answer is marked `aria-busy` while it streams, so screen readers read it once. Citations are buttons named after their source; their preview is a tooltip that also opens on focus and closes with Escape. Copy and feedback are announced in a polite live region. With reduced motion the text appears at once."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
