import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stamp",
  title: "Stamp",
  description:
    "A decision made with a rubber stamp. Pick a face from the rack (Approved, Returned, Refused…), then press Stamp or click the document where the mark belongs: the stamp comes down, squashes and lifts, leaving a tilted inked mark. It can be lifted again for a few seconds; after that it is final, like ink. StampMark shows past decisions in lists.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Approving, returning or refusing a claim, an invoice, a timesheet or a request in a review queue",
    "Sign-off moments that deserve weight: releasing a build, closing a month, accepting a deliverable",
    "Showing past outcomes at a glance in tables of documents (Paid, Void, Overdue)",
  ],
  examples: [
    { title: "Stamp", controls: ["Undo window", "5 s None", "Claim", "Clear the decision"], registry: ["stamp", "button", "segmented-control"] },
    { title: "Marks in a list", controls: [], registry: ["stamp"] },
  ],
  registry: ["stamp"],
  props: [
    {
      title: "Stamp",
      rows: [
        { name: "faces", type: "{ value: string; label: string; tone?: StampTone }[]", description: "The faces on the rack, 1 to 5. tone picks the ink: success, warning, danger (default), accent or neutral." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "The face stamped on the document, controlled or uncontrolled. Set it back to null to clear a decision from outside." },
        { name: "onValueChange", type: "(value: string | null) => void", description: "Called with the face when the stamp lands, and with null when it is lifted during the undo window." },
        { name: "children", type: "ReactNode", description: "The document the mark lands on. Clicks on links and buttons inside it keep their own meaning." },
        { name: "label", type: "string", description: "Accessible name of the whole control." },
        { name: "detail", type: "string", description: "Second line printed on the stamp: a date, initials, a reference. Pass a fixed string so server and client render the same." },
        { name: "undoMs", type: "number", default: "5000", description: "How long the stamp can be lifted again. 0 makes it final at once." },
        { name: "tiltKey", type: "string", default: "label", description: "Seed for the mark's tilt, so the same document always shows the same angle." },
        { name: "labels", type: "Partial<StampLabels>", default: "STAMP_LABELS", description: "The Stamp button's words before and after, the Undo word and the hint under the controls." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "Locks the rack and the stamp; the root's class and style." },
      ],
    },
    {
      title: "StampMark",
      rows: [
        { name: "label / detail", type: "string / string", description: "The word and an optional second line. Read as plain text, so a table cell reads 'Paid 02 DEC'." },
        { name: "tone", type: "StampTone", default: "\"danger\"", description: "The ink colour." },
        { name: "tilt", type: "number", default: "from the label", description: "Degrees of tilt." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "sm fits a table row." },
      ],
    },
  ],
  handles: [
    "The rack is a radiogroup with one Tab stop; arrows move and choose, and it locks once something is stamped",
    "Stamp places the mark in the lower right; a click on the document places it where you clicked, kept clear of the edges",
    "The press is one motion: the stamp drops onto the spot, squashes on contact as the ink appears, lifts away, and the paper takes a small knock",
    "Ink looks pressed, not printed: a double border, a speckled mask and a tilt that stays the same for the same document",
    "Undo and the final state never strand focus: Undo hands focus to the Stamp button when its window closes or the app clears the mark, and the Stamp button stays focusable but aria-disabled once stamped",
  ],
  states: [
    { state: "Stamp", moves: "Stamp drops, squashes, lifts; mark appears at contact; paper jolts", timing: "720ms" },
    { state: "Undo window", moves: "Undo shows beside the Stamp button; the hint counts the seconds you have", timing: "undoMs" },
    { state: "Final", moves: "Undo goes away, the Stamp button reads Stamped and is locked", timing: "instant" },
    { state: "Lifted", moves: "Mark disappears, rack unlocks", timing: "instant" },
    { state: "Reduced motion", moves: "No drop or jolt; the mark simply appears", timing: "instant" },
  ],
  worksWith: [
    { slug: "hold-button", title: "Hold Button", note: "A press-and-hold confirm for a decision with no document to mark." },
    { slug: "toast", title: "Toast", note: "Confirm the decision elsewhere in the app once it is final." },
    { slug: "badge", title: "Badge", note: "A quieter status label when the moment needs no ceremony." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The control is a labelled group: a radiogroup of faces, the Stamp button and, for a while, Undo. A polite live region says what was stamped and how long Undo lasts, and says when the stamp is lifted. The document itself stays whatever it is (an article, a table); clicking it to place the mark is a pointer convenience, the Stamp button does the same from the keyboard.",
        "Ink colours come from the kit's signal palette with dark-mode variants, and the word is always printed, so the decision never depends on colour.",
      ],
    },
    {
      title: "Final means final in your data too",
      paragraphs: [
        "Save the decision on the server when the undo window ends, not when the stamp lands, or save at once and delete it on undo. Either way the stamp should match what the server believes; render StampMark from the stored decision afterwards.",
      ],
    },
  ],
  whenToUse: ["A reviewer makes one decision about one document and the moment deserves a little weight."],
  whenNotToUse: [
    "Many decisions in a row (a triage list): use plain buttons or keyboard shortcuts, the ceremony slows people down.",
    "A status that changes often: use [Badge](/docs/badge).",
  ],
};

export default meta;
