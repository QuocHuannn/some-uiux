import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pii-redaction",
  title: "PII Redaction",
  description: "A chat composer that masks personal data before it leaves the browser. Names, emails, phone numbers, card numbers and keys turn into placeholders the model answers with, and the real values are filled back into the reply on this side. A chip per value lets the person send one as is, and a switch shows exactly what the model saw.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: [],
  examples: [
    {
      title: "PII Redaction",
      controls: [],
      registry: ["pii-redaction"],
    }
  ],
  registry: ["pii-redaction"],
  props: [
    {
      rows: [
        { name: "respond", type: "(masked, signal) => string | Promise<string> | AsyncIterable<string>", description: "Your model call. It only ever sees placeholders such as EMAIL_1; the ones it writes back are filled in. Return the text, a promise of it or a stream of deltas; throw and the reply shows the error." },
        { name: "names", type: "string[]", description: "Names to mask, e.g. contacts from your CRM. Patterns cover emails, phone numbers in international form, 16-digit card numbers and secret keys." },
        { name: "defaultValue", type: "string", description: "Text already in the composer." },
        { name: "title", type: "ReactNode", default: "\"Assistant\"", description: "Header title." },
        { name: "placeholder / emptyText", type: "string / ReactNode", description: "Composer placeholder and the empty-thread line." },
        { name: "Chips", type: "-", description: "One per value found, in the order it appears. Pressing a chip sends that value as is (struck through), pressing again masks it. Keys are always masked and their chip is locked." },
        { name: "Helpers", type: "-", description: "detectPii, maskSegments, flattenSegments and restoreSegments are exported, so the same masking can run on a server or in a test." }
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
        "- Masked values are marked under the transparent textarea, letter for letter, so typing and selection stay native. Hovering or focusing a chip lights its value in the text.",
        "- Chips are toggle buttons (aria-pressed means masked) named with the value and its placeholder; the locked key chip says why it cannot be sent.",
        "- The line under the composer says how many items will be masked and is announced; the thread is a log, errors are alerts. Enter sends, Shift+Enter adds a line.",
        "- Reduced motion shows the reply whole, values filled in, with no word-by-word reveal or swap."
      ]
    },
    {
      title: "What it does not do",
      paragraphs: [
        "Detection runs on patterns and the names you pass. It does not find a name it was not given, an address or a free-form ID: treat it as a seat belt, and keep masking on the server too."
      ]
    }
  ],
  whenToUse: [
    "Support and sales assistants where people paste customer details into a prompt.",
    "Showing users, auditors or a privacy review exactly what reaches the model."
  ],
  whenNotToUse: [
    "Telling people a policy blocked or trimmed a request: use [Guardrail Notice](/docs/guardrail-notice).",
    "A plain chat input with attachments and tools: use [Chat composer](/docs/chat-composer)."
  ]
};

export default meta;
