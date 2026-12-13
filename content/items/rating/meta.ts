import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "rating",
  title: "Rating",
  description: "A row of stars to score something, in whole or half steps, with a hover preview and a read-only display that fills any fraction.",
  section: "Components",
  category: "Forms",
  usedFor: ["Rate an AI answer", "Score a model or a run", "Review a template", "Show an average score"],
  examples: [{ title: "Rating", controls: [], registry: ["rating"] }],
  registry: ["rating"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "number", default: "0", description: "The score; 0 means none." },
        { name: "max", type: "number", default: "5", description: "Number of stars." },
        { name: "step", type: "1 | 0.5", default: "1", description: "Whole or half stars. With 0.5 the left half of a star picks the half score." },
        { name: "clearable", type: "boolean", default: "true", description: "Pressing the picked score again, Delete or Backspace clears it." },
        { name: "labels", type: "string[]", description: "A word per whole score, read with the score (\"4 stars, Good\")." },
        { name: "showLabel", type: "boolean", default: "false", description: "Shows the word, or \"3.5 / 5\", after the stars. It follows the hover." },
        { name: "onHoverChange", type: "(value: number | null) => void", description: "The score under the pointer while hovering; null when it leaves." },
        { name: "readOnly", type: "boolean", default: "false", description: "A display: role img named \"Rated 4.3 out of 5\", fills any fraction, not focusable." },
        { name: "disabled", type: "boolean", default: "false", description: "Dimmed and not editable." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "16, 20 or 24px stars." },
        { name: "icon", type: "ReactNode", description: "Your own glyph: an SVG that fills with currentColor. The fill colour is --su-rating (default amber-400)." },
        { name: "name / required", type: "string / boolean", description: "Form name of the radios, and required." },
        { name: "aria-label / aria-labelledby", type: "string", description: "Names the group. Use one of them." }
      ]
    }
  ],
  handles: [
    "Backs every score with a native radio (visually hidden), so Tab, the arrow keys and form submission behave like any radio group.",
    "Previews the score under the pointer, by half star with step 0.5, and picks it on a press; RTL flips the halves.",
    "Clears on a second press of the picked score, on Delete or Backspace, or with the 0 key; digits 1–9 jump to a whole score.",
    "Draws the focus ring around the whole star of the focused radio.",
    "Fills fractional values exactly in read-only mode (4.3 fills 30% of the fifth star).",
    "Pops the star you pressed once (280ms, a small overshoot); nothing moves on first render."
  ],
  states: [
    { state: "First render", moves: "Nothing. The stars paint filled to the value", timing: "none" },
    { state: "Hover", moves: "The fill follows the pointer, star by star or half by half", timing: "120ms, ease out" },
    { state: "Pick", moves: "The pressed star scales to 1.18 and back", timing: "280ms, spring" },
    { state: "Clear", moves: "The fill drains back to the empty stars", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "No pop, no fill transition", timing: "none" }
  ],
  worksWith: [
    { slug: "message-actions", title: "Message actions", note: "Pairs with it: a rating in the feedback row under an answer." },
    { slug: "slider", title: "Slider", note: "Alternative: a Slider for a continuous score or a range." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The group is a radiogroup named by aria-label or aria-labelledby; each score is a native radio named \"3 stars\" (plus its word when labels is set). Arrow keys move and pick as in any radio group, so the group needs no custom key handling beyond clearing and digits. The read-only display is one image with the value in its name. The score never rests on colour alone: the readout and the radio names carry it."
      ]
    }
  ],
  whenToUse: ["A quick score from 1 to 5 (or 10) on an answer, a run or a template, and showing an average."],
  whenNotToUse: ["A yes/no verdict: use thumbs in [Message actions](/docs/message-actions).", "A precise number on a wide range: use a [Slider](/docs/slider)."]
};

export default meta;
