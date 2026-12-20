import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "clean-paste-input",
  title: "Clean Paste Input",
  description:
    "A text field for IDs, codes, handles and account numbers that cleans what a copy drags along: zero-width characters, direction controls, soft hyphens, tag-character smuggling and odd spaces are removed from every paste on the spot, with Undo and a list of what went. Hidden characters that arrive another way get a one-tap fix, and look-alike letters (a Cyrillic р in a Latin word, fullwidth or styled letters) are marked in a readback with an offer to use the plain ones.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Account numbers, IBANs, coupon codes and order references that fail to match because of an invisible character",
    "Handles, workspace names and domains that could imitate someone else's",
    "Any field where people paste from PDFs, chat apps and web pages",
  ],
  examples: [
    { title: "Clean Paste Input", controls: [], registry: ["clean-paste-input", "button"] },
    { title: "Look-alike letters", controls: [], registry: ["clean-paste-input"] },
  ],
  registry: ["clean-paste-input"],
  props: [
    {
      title: "CleanPasteInput",
      rows: [
        { name: "label / hint", type: "ReactNode", description: "Visible label (leave out inside a Form Field) and help shown while there is nothing to report." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "Controlled or not. onValueChange gets the cleaned paste, fixes and Undo." },
        { name: "multiline / rows", type: "boolean / number", default: "false / 3", description: "A textarea instead of one line. One line turns pasted line breaks into spaces." },
        { name: "trim", type: "boolean", default: "true", description: "Trim spaces when a paste replaces the whole value. A paste in the middle keeps its spaces." },
        { name: "lookalikes", type: "\"warn\" | \"off\"", default: "\"warn\"", description: "Mark look-alike and styled letters. Turn off for free text in any script." },
        { name: "messages", type: "Partial<CleanPasteMessages>", description: "Every visible string." },
        { name: "…input props", type: "InputHTMLAttributes", description: "id, name, placeholder, disabled, readOnly, aria-describedby and the rest go to the field." },
      ],
    },
    {
      title: "Pure helpers",
      rows: [
        { name: "cleanHidden(text)", type: "CleanReport", description: "The cleaned text and what was removed, by kind. Visible letters are never changed." },
        { name: "findLookalikes(text)", type: "LookalikeReport", description: "Each look-alike or styled letter with its exact offsets, name and plain twin, plus the plain value when every one has a twin." },
      ],
    },
  ],
  handles: [
    "A paste is cleaned before it lands: zero-width spaces and joiners, byte order marks, direction overrides, isolates and marks, soft hyphens, Hangul fillers, other invisible format characters, variation-selector and tag-character smuggling. Non-breaking, em, thin and other odd spaces (and the blank Braille pattern) become plain ones; line and paragraph separators become line breaks.",
    "The joiners real text needs stay: emoji sequences, Persian and Indic shaping, one variation selector after an emoji (the same stripper as AI Paste Guard). A zero-width space is removed even between Thai or Japanese words, where it only hints at a line break.",
    "Says what it removed, counted by kind, and Undo puts the paste back exactly, until the next edit.",
    "Hidden characters that arrive another way (autofill, a restored draft, a script) get a warning and Remove them.",
    "Look-alikes are judged per word, as browsers judge domain labels: Cyrillic, Greek, Armenian, Cherokee or Lisu letters in a Latin word (or any other script mix besides Latin with Chinese, Japanese or Korean), a word made only of look-alikes, fullwidth and styled letters, and small capitals or phonetic letters (ᴘᴀʏᴘᴀʟ, pɑypɑl). A name written in one script stays alone, and a dotless ı in a word with other Turkish letters is left as written.",
    "Look-alikes are never changed on their own: the readback marks each one, the list names it and its plain twin, Use swaps them all, and Keep accepts the value until it changes.",
    "Every button that goes away hands focus back to the field with the caret placed.",
  ],
  states: [
    { state: "Cleaned paste", moves: "The removed list and Undo appear under the field", timing: "none" },
    { state: "Warning", moves: "The field takes an amber ring", timing: "200ms" },
  ],
  worksWith: [
    { slug: "ai-paste-guard", title: "AI Paste Guard", note: "For prompts: holds a rich-text paste that hides instructions." },
    { slug: "email-input", title: "Email Input", note: "Typo'd mailbox domains." },
    { slug: "form-field", title: "Form Field", note: "Label, hint and error around the field." },
  ],
  notes: [
    {
      title: "A first filter",
      paragraphs: [
        "The look-alike table covers single letters that pass for an ASCII letter or digit in the scripts above (from Unicode's confusables data), not all of Unicode's confusables, and a legitimate word made only of such letters (a short Russian word like шар) is marked too (Keep accepts it). Normalise and compare on the server as well, for example with a UTS #39 skeleton, before you reserve a name.",
      ],
    },
  ],
  whenToUse: ["Fields whose value is compared, looked up or shown as an identity: codes, account numbers, handles, domains."],
  whenNotToUse: ["Prompt boxes for AI models: use [AI Paste Guard](/docs/ai-paste-guard), which also reads hidden HTML."],
};

export default meta;
