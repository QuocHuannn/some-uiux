import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "quote-reply",
  title: "Quote Reply",
  description: "Select a passage in an assistant message and a small toolbar offers Quote, Explain and Rewrite for it. The chosen passage lands above the composer as a quote with a remove button, so the follow-up is about exactly that text.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Quote Reply",
      controls: ["Select a phrase"],
      registry: ["quote-reply"],
    }
  ],
  registry: ["quote-reply"],
  props: [
    {
      title: "QuoteReply",
      rows: [
        { name: "children", type: "ReactNode", description: "The message the reader selects from." },
        { name: "onAction", type: "(action, text) => void", description: "An action on the selected text (whitespace collapsed). The selection is cleared afterwards." },
        { name: "actions", type: "QuoteAction[]", default: "Quote, Explain, Rewrite", description: "{ id, label, icon? }; icon is \"quote\", \"explain\", \"rewrite\" or your own node." },
        { name: "minLength", type: "number", default: "2", description: "Shortest selection, in characters, that shows the toolbar." }
      ]
    },
    {
      title: "QuotedReply",
      rows: [
        { name: "text", type: "string", description: "The quoted passage, cut to two lines." },
        { name: "label", type: "string", default: "\"Replying to\"", description: "What the reply asks of it, e.g. Explain." },
        { name: "onRemove", type: "() => void", description: "Adds a remove button." }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Behaviour",
      paragraphs: [
        "- The toolbar sits above the selection, centred and kept inside the message. On a touch screen it goes below, out of the way of the system's own selection menu, and its buttons are 36px tall.",
        "- Pressing the toolbar keeps the selection. Escape puts the toolbar away until the selection changes."
      ]
    },
    {
      title: "Accessibility",
      paragraphs: [
        "- The toolbar is a role=toolbar with one Tab stop and arrow keys between its buttons; it comes right after the message in Tab order, and its arrival is announced.",
        "- Keyboard users select with caret browsing (Shift and the arrow keys), then Tab to the toolbar."
      ]
    }
  ],
  whenToUse: [
    "Follow-up questions about one sentence of a long answer.",
    "Asking for a rewrite or an explanation of a specific passage."
  ],
  whenNotToUse: [
    "Actions on the whole message (copy, regenerate, rate): use [Message actions](/docs/message-actions).",
    "Comments pinned to text for other people: use [Anchored comments](/docs/anchored-comments)."
  ]
};

export default meta;
