import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-inline-edit",
  title: "AI Inline Edit",
  description:
    "A plain writing surface where AI edits happen inside the text instead of in a chat. Select some words, or leave the caret in a sentence, and press Cmd or Ctrl+K: a small prompt opens right under them with quick actions and room for your own instruction. The rewrite arrives in the paragraph as a word diff, struck words and new words side by side with the untouched rest dimmed until the stream reaches it. Keep or drop each change, or all of them, and undo the result. When a paragraph trails off, a suggested ending waits in grey for Tab.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["AI editing in a notes, docs or email editor", "Shortening, clarifying or changing the tone of a passage in place", "Autocomplete at the end of a paragraph", "Any AI change that should be reviewed word by word before it lands"],
  examples: [
    { title: "AI Inline Edit", controls: ["Demo", "Restore the sample text"], registry: ["ai-inline-edit", "button"] },
    { title: "Your model", controls: ["Next edit", "Works Fails", "onChange"], registry: ["ai-inline-edit", "segmented-control"] },
  ],
  registry: ["ai-inline-edit"],
  props: [
    {
      rows: [
        { name: "defaultDocument", type: "{ title, paragraphs: string[] }", default: "volunteer day notes", description: "The text to start from. Paragraphs are plain text; Enter splits one and Backspace at the start joins it to the one above." },
        { name: "onRequestEdit", type: "(request, signal) => AsyncIterable<string> | Promise<string>", default: "rule-based rewrites of the sample; without it your own document has no rewrite prompt", description: "Returns only the replacement for the selected words, as deltas or one string. The request has { text, instruction, action, before, after, paragraph }. Stop and Escape abort the signal and keep the words already shown for review; throwing shows the message with Try again." },
        { name: "onSuggest", type: "((request, signal) => Promise<string | null>) | null", default: "for the sample, one that finishes trailing sentences", description: "Asked for an ending once the writer pauses with the caret after a paragraph's last character; return the grey text or null. Typing, moving the caret or leaving the paragraph aborts it. null turns suggestions off." },
        { name: "actions", type: "{ id, label, instruction }[]", default: "Make shorter, Make it clearer, Warmer tone, More formal, Fix spelling", description: "Quick actions in the prompt. A typed instruction always appears first as Ask: …" },
        { name: "onChange", type: "(document) => void", description: "Called when typing settles (400ms), and at once after an edit is applied, a suggestion is taken, or undo and redo run." },
        { name: "author", type: "{ name, avatar? }", default: '{ name: "Dario Mendes" }', description: "Shown in the header with initials unless you pass a photo." },
        { name: "className", type: "string", description: "On the root card, up to 720px wide." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of defaultDocument or author is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "One floating layer follows the edit: the prompt under the selection, then Rewriting with Stop, then the review bar with what is left, then a receipt with Undo, each fading into the same box",
    "The rewrite is diffed against the selection word by word as it streams; original words the stream has not reached stay dimmed instead of turning into deletions, and new words develop in",
    "In review every change is a focusable group named after what it does (Change “a really large number of” to “many”); Enter keeps it, Backspace drops it, focus moves to the next one, and a small toolbar appears on hover or focus",
    "Cmd or Ctrl+Enter keeps everything, Escape drops everything, and Escape while streaming stops with the words so far left to review",
    "Each paragraph is a plain-text editable element that React mounts once and then leaves alone, so keystrokes cause no renders and the caret stays put",
    "The suggestion lives in a single aria-hidden, non-editable span after the caret and is excluded from the saved text; accepting it lights the new words for a moment with a highlight range rather than extra markup",
    "Cmd or Ctrl+K is only taken while focus is in the editor, leaving the shortcut free for the rest of your app",
  ],
  states: [
    { state: "Selection", moves: "An Edit button appears above the words", timing: "140ms fade" },
    { state: "Prompt", moves: "Opens under the selection; the words stay tinted", timing: "160ms" },
    { state: "Streaming", moves: "Struck and new words grow at the stream edge; the rest stays dim", timing: "frame loop, whole words" },
    { state: "Review", moves: "Changes take focus in turn; a decided change settles with a short tint", timing: "500ms" },
    { state: "Applied", moves: "Paragraph is editable again; receipt with Undo", timing: "160ms, leaves after 6s" },
    { state: "Suggestion", moves: "Grey text after the caret; taking it glows once", timing: "after 650ms idle; 900ms glow" },
    { state: "Error", moves: "Message with Try again and Close in the layer", timing: "instant" },
    { state: "Reduced motion", moves: "Diffs, ghost text and the layer appear without fades, glows or travel", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ai-side-panel", title: "AI Side Panel", note: "An assistant beside the page for questions and larger edits." },
    { slug: "ghost-text", title: "Ghost Text", note: "Suggestions inside a single field or textarea." },
    { slug: "diff", title: "Inline Diff & Change Summary", note: "Reviewing a finished rewrite as a prose diff." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The text sits in a named region where every paragraph is a multiline textbox, so native caret keys, selection and assistive editing all apply. The prompt is a named dialog: an input with role combobox drives an actions listbox through aria-activedescendant.",
        "Removed and added words are real del and ins elements with spoken Removed and Added prefixes, plus a strike and a tint, so color is never the only signal. Streaming, review, applied, stopped and dismissed states are announced through one polite status; failures use role alert.",
      ],
    },
    {
      title: "Connecting a model",
      paragraphs: ["Ask the model for the replacement of the selected words only, not the whole paragraph; the editor diffs it against the selection. When a selection crosses paragraphs, only the first is edited. Keep suggestions to a clause or a sentence and return null when unsure."],
    },
  ],
  whenToUse: ["Adding AI rewriting and autocomplete to an editor where people approve every change."],
  whenNotToUse: [
    "Rich formatting with headings, lists and links: use [Rich Editor](/docs/rich-editor).",
    "Questions about a page or edits across it: use [AI Side Panel](/docs/ai-side-panel).",
    "Suggestions in one input field: use [Ghost Text](/docs/ghost-text).",
  ],
};

export default meta;
