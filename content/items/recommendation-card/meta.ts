import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "recommendation-card",
  title: "Recommendation Card",
  description: "One recommendation an agent makes in its reply: what to do, why, and how sure it is, with Accept in reach and the alternatives one click away. Accepting or picking an alternative sends the choice, shows a slow or failed send, and leaves a receipt of what was chosen.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["A fix, a plan or a setting the agent suggests", "A next step that needs the person's yes", "A decision with a clear favourite and a few fallbacks", "A record of what was decided in a past turn"],
  examples: [
    { title: "Recommendation Card", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["recommendation-card"] },
    { title: "An alternative chosen", controls: [], registry: ["recommendation-card"] },
  ],
  registry: ["recommendation-card"],
  props: [
    {
      rows: [
        { name: "titlerequired", type: "ReactNode", default: "required", description: "The recommendation as a short sentence. Names the card." },
        { name: "titleText", type: "string", description: "Plain text of the title for the receipt, when the title is not a string." },
        { name: "question", type: "ReactNode", description: "What was asked, small above the title." },
        { name: "children", type: "ReactNode", description: "The reason, a sentence or two." },
        { name: "confidence / confidenceLabel", type: '"low" | "medium" | "high" / string', description: "Three bars and a word (\"High confidence\"). The label replaces the word." },
        { name: "alternatives", type: "{ id, label, description? }[]", description: "Folded under Other options, each with a Use this button." },
        { name: "id", type: "string", default: '"recommended"', description: "What Accept sends." },
        { name: "value / defaultValue", type: "string", description: "The id that was sent. With `submitted`, renders the receipt of a past turn; an alternative strikes the title through." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The choice was sent: buttons give way to a receipt line." },
        { name: "onSubmit", type: "(id: string) => void | Promise<unknown>", description: "Accept or Use this sends at once. A promise keeps that button busy and the others off; a rejection keeps the card open with the reason." },
        { name: "acceptLabel / alternativesLabel", type: "string", default: '"Accept" / "Other options"', description: "Button labels." },
        { name: "defaultShowAlternatives", type: "boolean", default: "false", description: "Open the alternatives on mount." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Read only, without buttons." },
      ],
    },
  ],
  handles: [
    "Puts the recommendation, its reason and its confidence first, with Accept as the one primary action.",
    "Shows confidence as three bars and a word, never colour alone.",
    "Folds the alternatives open on demand (a disclosure button with aria-expanded), each with its own button named after it.",
    "Shows a slow send on the button pressed, turns the others off, and keeps the card open with the reason when it fails.",
    "Ends in a receipt that says what was accepted, or strikes the title through when an alternative won.",
  ],
  states: [
    { state: "Other options", moves: "The alternatives fold open, the chevron turns", timing: "180ms, ease-out" },
    { state: "Sending", moves: "The pressed button shows a spinner, the others turn off", timing: "Until the promise settles" },
    { state: "Sent", moves: "Buttons give way to the receipt line", timing: "Instant" },
    { state: "Reduced motion", moves: "The fold opens at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "comparison-card", title: "Comparison Card", note: "When the options deserve a side-by-side table." },
    { slug: "option-list", title: "Option List", note: "When there is no favourite to recommend." },
    { slug: "ai-answer", title: "AI Answer", note: "The longer written answer the recommendation comes from." },
  ],
  notes: [],
  whenToUse: [
    "An agent has a clear favourite and wants a yes before acting, with fallbacks if the person disagrees.",
  ],
  whenNotToUse: [
    "Options of equal weight: use [Option List](/docs/option-list).",
    "Options that differ in many ways: use [Comparison Card](/docs/comparison-card).",
    "Approving a risky action with its details: use [Approval Prompt](/docs/approval-prompt).",
  ],
};

export default meta;
