import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "certificate-unroll",
  title: "Certificate Unroll",
  description:
    "A certificate that arrives rolled up under a ribbon. Open it and the two rolls part from the middle, the sheet lies flat between them and the seal lands last. The engraved border and the seal are drawn line by line to fit any size, and it can be rolled up again.",
  section: "Blocks",
  category: "Education",
  usedFor: ["The end of a course, a lesson path or an exam", "A race result, a donation or a membership worth keeping", "An award sent by link"],
  examples: [
    { title: "Certificate Unroll", controls: [], registry: ["certificate-unroll"] },
    { title: "Already open, with a long name", controls: [], registry: ["certificate-unroll"] },
  ],
  registry: ["certificate-unroll"],
  props: [
    {
      rows: [
        { name: "recipient / title / issuer", type: "string", default: "required", description: "Who it is for, what it certifies and who gives it." },
        { name: "lead", type: "string", default: '"This certifies that"', description: "The line before the name." },
        { name: "body", type: "ReactNode", description: "A sentence or two under the title." },
        { name: "date / serial", type: "string", description: "Shown as given. The serial stands at the top in the monospace font." },
        { name: "dateLabel", type: "string", default: '"Date"', description: "The word under the date." },
        { name: "signatures", type: "{ name, role?, mark? }[]", default: "[]", description: "Up to two read best. mark is a drawn signature over the name." },
        { name: "seal", type: "ReactNode", default: "a check", description: "In the middle of the seal: a glyph or up to three characters." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "- / false / -", description: "Rolled up or flat." },
        { name: "openLabel / closeLabel", type: "string", default: '"Open the certificate" / "Roll it up"', description: "The words on the button." },
        { name: "actions", type: "ReactNode", description: "Your own buttons beside it, such as Download." },
        { name: "className", type: "string", description: "Classes for the outer box. Set --su-accent on it for the colour of the engraving, the ribbon and the seal." },
      ],
    },
  ],
  handles: [
    "Keeps its place on the page rolled or flat, so nothing below it moves.",
    "Draws the border from the sheet's real size, with whole waves on every side.",
    "Sets longer names smaller before it breaks them.",
    "Can be turned back halfway: the rolls go from where they are.",
    "Prints as a flat sheet with its colours and without the buttons, even while it is rolled up.",
  ],
  states: [
    { state: "Open", moves: "The ribbon goes, the rolls part and thin out as the sheet appears between them", timing: "900ms" },
    { state: "Opened", moves: "The seal lands with a small turn", timing: "pop (670ms), after 820ms" },
    { state: "Roll up", moves: "The seal lifts, the rolls meet in the middle, the ribbon closes", timing: "900ms" },
    { state: "Reduced motion", moves: "The sheet is there, or rolled up, at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "quiz-player", title: "Quiz Player", note: "The last test before it." },
    { slug: "copy-button", title: "Copy Button", note: "A link to the certificate, beside it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "One button opens and closes it, says which it is and keeps the focus. While it is rolled up its text is out of reach for screen readers and the Tab key. The border, the rolls and the seal are decoration.",
      ],
    },
  ],
  whenToUse: ["Something was finished and is worth a moment."],
  whenNotToUse: ["A receipt or an invoice: use [Receipt Card](/docs/receipt-card).", "A list of many awards: a plain row for each reads faster."],
};

export default meta;
