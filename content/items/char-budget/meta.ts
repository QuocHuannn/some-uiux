import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "char-budget",
  title: "Char Budget",
  description:
    "A message box measured against every place the text is going at once: a short post (links count 23, emoji and CJK count 2), SMS parts in GSM-7 or UCS-2, a long post and a search snippet, counted as people see characters. It names the characters that silently turn a one-part SMS into a pricier UCS-2 message, finds each one in the text, and swaps the ones with a plain form, with Undo.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "SMS and notification composers where an extra part costs money",
    "Cross-posting one message to several channels with different limits",
    "Meta descriptions and other text that is cut off near a length",
  ],
  examples: [
    { title: "Char Budget", controls: ["Sample", "Curly quotes Emoji Hidden char Long"], registry: ["char-budget"] },
    { title: "Your own targets", controls: [], registry: ["char-budget"] },
  ],
  registry: ["char-budget"],
  props: [
    {
      title: "CharBudget",
      rows: [
        { name: "label", type: "ReactNode", default: "\"Message\"", description: "Visible label, tied to the textarea." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (value) => void", description: "Controlled or not; onValueChange also fires for the plain-characters swap and Undo." },
        { name: "targets", type: "CharTarget[]", default: "CHAR_TARGETS", description: "`{ kind: \"weighted\", limit? }`, `{ kind: \"sms\", maxSegments? }` or `{ kind: \"graphemes\", label, limit, soft? }`." },
        { name: "announce", type: "boolean", default: "true", description: "Speak \"Too long for…\" or \"Fits\" when it changes, after typing pauses." },
        { name: "messages", type: "Partial<CharBudgetMessages>", description: "Every visible and spoken string." },
        { name: "…textarea props", type: "TextareaHTMLAttributes", description: "rows (default 4), id, name, placeholder, disabled and the rest go to the textarea." },
      ],
    },
    {
      title: "Pure helpers",
      rows: [
        { name: "graphemes / weightedLength / smsInfo", type: "functions", description: "What people see as characters; the weighted post count; encoding, units, parts and named culprits." },
        { name: "toPlainSms / measureTargets", type: "functions", description: "Swap culprits that have a plain form; measure text against a list of targets." },
      ],
    },
  ],
  handles: [
    "Counts graphemes: 👍🏽, a flag and an accented letter typed as two characters each count once.",
    "The weighted count follows the microblog rules: NFC first, each link 23 (trailing punctuation is not part of the link; a bare domain like spokeandchain.com counts as a link too, so the count errs long, never short), emoji sequences 2, CJK and most non-Latin 2.",
    "SMS: the full GSM 03.38 alphabet and extension table (€, [, ] and friends cost two), 160/153 per part in GSM-7 and 70/67 in UCS-2, and a split never breaks an escape or surrogate pair.",
    "Names each culprit that forces UCS-2, including ones you cannot see: a zero-width space, a soft hyphen, a non-breaking space, an accent typed as two characters. Each one is a button that selects its next occurrence in the text.",
    "\"Use plain characters\" swaps every culprit with a plain form in one step and keeps focus in the text; Undo restores it until the next edit. Emoji and other scripts are left alone and stay listed.",
    "Rows turn amber at 90% and red when over, with how much over in words, not only colour.",
  ],
  states: [
    { state: "Typing", moves: "Each bar scales to the new length", timing: "200ms" },
    { state: "Announcement", moves: "The verdict is spoken once typing pauses", timing: "700ms after the last change" },
    { state: "Reduced motion", moves: "Bars jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "A single-limit counter for ordinary fields." },
    { slug: "clean-paste-input", title: "Clean Paste Input", note: "Strip invisible characters on the way in." },
  ],
  notes: [
    {
      title: "Limits are inputs, not promises",
      paragraphs: [
        "The short post preset follows the weighting X documents for posts (280). Platform limits change, carriers may use national shift tables, and gateways bill differently, so pass your own targets and keep the server's count authoritative.",
      ],
    },
  ],
  whenToUse: ["Text that goes to more than one channel, or to SMS, where a single character can double the cost."],
  whenNotToUse: ["One field with one limit: use [Form Field](/docs/form-field)'s `maxLength` counter."],
};

export default meta;
