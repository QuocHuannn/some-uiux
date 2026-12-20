import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-paste-guard",
  title: "AI Paste Guard",
  description:
    "A prompt box that reads the rich-text flavour of every paste and holds it when it carries text the person could not see: white or zero-size text, HTML comments, off-screen elements, instructions hidden in alt text, invisible Unicode tag characters. It shows what you saw beside how much more the model would read, marks phrasing aimed at an AI, and offers to paste only the visible text, everything, or nothing, with Undo.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Chat and agent composers that accept pasted web pages, docs and email",
    "Support and research tools where people paste content from unknown sites",
    "Drop and share targets that hand rich text to a model",
  ],
  examples: [
    { title: "AI Paste Guard", controls: ["Paste", "Recipe page", "Docs page", "Chat message", "Clean text"], registry: ["ai-paste-guard"] },
    { title: "Held paste", controls: [], registry: ["ai-paste-guard"] },
  ],
  registry: ["ai-paste-guard"],
  props: [
    {
      rows: [
        { name: "label", type: "ReactNode", default: "\"Message\"", description: "The visible label." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (text) => void", description: "Controlled or uncontrolled text, including pastes." },
        { name: "review", type: "ClipboardSample", description: "{ html?, text? } to review now (a drop, a share target, a demo). Each new object is reviewed once, for the end of the text." },
        { name: "sourceBackground", type: "string", description: "Background of the pages people copy from, for same-colour text. Default white, or dark when most of the paste is light text." },
        { name: "onDecision", type: "(\"visible\" | \"all\" | \"cancel\", scan) => void", description: "Each choice with the scan, e.g. for an audit log." },
        { name: "messages", type: "Partial<AiPasteMessages>", description: "Every visible string; `kinds` (how a passage was hidden) may be partial." },
        { name: "placeholder / rows / disabled / id / name / ref / className", type: "-", description: "Passed to the textarea; className goes on the wrapper." },
        { name: "scanPaste / findInjection / decodeTagCharacters", type: "pure functions", description: "The scanner on its own, safe on the server: visible text, hidden passages with how they were hidden, and AI-directed phrases." },
      ],
    },
  ],
  handles: [
    "Reads the text/html flavour of a paste and holds it only when something in it was invisible; clean pastes go straight in.",
    "Lists each hidden passage with how it was hidden (comment, hidden element, same colour as the background, zero size, off-screen, clipped, alt or title text, tag characters), whether a plain-text paste would carry it too, and the AI-directed phrase marked. Passages that steer the model come first.",
    "Plain-text pastes are read too: runs of zero-width characters, bidi controls that show text in a different order than the model reads it, and text smuggled in emoji variation selectors are held and left out of the visible paste. A lone joiner inside Persian, Indic or emoji text, one selector after an emoji or ideograph, and a word-break space in Thai or Japanese are normal text and pass.",
    "A paste longer than 500,000 characters is held and says how much was not checked, instead of checking only the start.",
    "Focuses Paste visible text only when a paste is held from the keyboard or pointer; Escape or Cancel leaves the field exactly as it was and returns the caret.",
    "Keeps the held paste's place while the person types around it, so it lands where they pasted.",
    "Undo restores the text from before the paste until the person types again.",
    "Announces the hold and each decision once in a polite live region.",
  ],
  states: [
    { state: "Held", moves: "The review panel unfolds under the field", timing: "glide fold, 280ms" },
    { state: "Decision", moves: "The panel folds away; the result line rises in with Undo", timing: "120ms out, 180ms in" },
    { state: "Reduced motion", moves: "The panel appears and goes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "Run scanPaste in its paste handler, or use this field as the composer's text area." },
    { slug: "guardrail-notice", title: "Guardrail Notice", note: "For what the model refused afterwards; this stops the injection before it is sent." },
    { slug: "pii-redaction", title: "PII Redaction", note: "The other paste check: personal data the person can see but should not send." },
  ],
  notes: [
    {
      title: "What it can and cannot see",
      paragraphs: [
        "The scan reads inline styles, simple class and id rules from style blocks, and attributes. It cannot run a page's scripts or full stylesheets, so text hidden by an external stylesheet arrives as visible. Treat it as a strong first filter, not a guarantee, and keep server-side defences for agents that act on what they read.",
      ],
    },
  ],
  whenToUse: [
    "Any text box whose content goes to a model and accepts pastes from the web.",
  ],
  whenNotToUse: [
    "Plain-text fields that never reach a model: a paste guard there only adds friction.",
    "Checking personal data before sending: use [PII Redaction](/docs/pii-redaction).",
  ],
};

export default meta;
