import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "confidence-marker",
  title: "Confidence Marker",
  description: "An answer with every claim underlined by how well it is backed: solid for a source, dashed for an inference, dotted for something the assistant could not check. A card says what each claim rests on, and a legend picks out one level at a time.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: [],
  examples: [
    {
      title: "Confidence Marker",
      controls: ["Legend", "Shown Hidden"],
      registry: ["confidence-marker"],
    }
  ],
  registry: ["confidence-marker"],
  props: [
    {
      rows: [
        { name: "claims", type: "ConfidenceClaim[]", description: "{ id, text, confidence?, basis?, paragraph? }. A claim without confidence is plain connecting text; paragraph starts a new paragraph. Keep the trailing space in text when the next claim continues the sentence." },
        { name: "legend", type: "boolean", default: "true", description: "One toggle per level with its count. Pressing one tints its claims and steps the rest of the text back; Show all clears it." },
        { name: "labels", type: "Partial<Record<Confidence, string>>", description: "Rename the levels, e.g. { grounded: \"Cited\" }. Defaults: From a source, Inferred, Unverified." },
        { name: "focus / defaultFocus / onFocusChange", type: "Confidence | null", description: "The level picked in the legend, controlled or not." },
        { name: "onClaimClick", type: "(claim) => void", description: "A click or Enter on a claim, e.g. to open its source. Without it a click pins the claim's card, which is how a touch screen reads it." },
        { name: "Interactions", type: "-", description: "Hover a claim (after a short pause) or focus it with the keyboard and a card opens above it with the level and its basis. Escape or a press elsewhere closes it." }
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
        "- Each marked claim is a button named with its words and its level (“…. Inferred”); the open card is its description (aria-describedby).",
        "- Levels never rest on colour alone: grounded is a solid line, inferred dashed, unverified dotted, and the legend and the card name them.",
        "- The legend toggles are buttons with aria-pressed. Reduced motion drops the colour transitions; nothing else moves."
      ]
    }
  ],
  whenToUse: [
    "An answer that mixes cited facts with estimates and guesses, so the reader can tell which is which.",
    "Review screens where someone checks an AI draft claim by claim before it goes out."
  ],
  whenNotToUse: [
    "Tying each sentence to its source passage: use [Grounded Answer](/docs/grounded-answer).",
    "Numbered [1] citations with a sources list: use [Citations](/docs/citations)."
  ]
};

export default meta;
