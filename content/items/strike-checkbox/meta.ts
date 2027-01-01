import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "strike-checkbox",
  title: "Strike Checkbox",
  description:
    "A checkbox ticked by pen. The tick runs on out of the box and crosses the label out in the same stroke, along every line when it wraps; untick it and the ink runs back. A native checkbox underneath, so forms, keys, links in the label and screen readers work as usual.",
  section: "Components",
  category: "Forms",
  usedFor: ["Lists people work through: a move, a trip, a shopping list", "Steps of a handover or an opening round, where what is done should stay readable", "A short set of tasks in onboarding"],
  examples: [
    { title: "Strike Checkbox", controls: ["Start over"], registry: ["strike-checkbox", "button"] },
    { title: "In a form", controls: ["Send", "Reset"], registry: ["strike-checkbox", "button"] },
    { title: "Any label", controls: ["Change the words"], registry: ["strike-checkbox", "input"] },
  ],
  registry: ["strike-checkbox"],
  props: [
    {
      rows: [
        { name: "label", type: "ReactNode", description: "The words that are crossed out, in a real <label>. Links, code and emphasis are fine; a link in it does not tick the box. Without a label give it an `aria-label`: then there is only the tick." },
        { name: "description", type: "ReactNode", description: "A line under the label, announced with it and never crossed out." },
        { name: "checked / defaultChecked", type: "boolean", default: "false", description: "Ticked or not, controlled or uncontrolled. A box that is ticked from the start is drawn at once." },
        { name: "onCheckedChange", type: "(checked: boolean) => void", description: "The new state on every press, after the native onChange, and when a form reset changes it. Without `checked`, also when the browser brings a ticked box back after Back. With `checked` set, leave it as it is to refuse: nothing is drawn." },
        { name: "indeterminate", type: "boolean", default: "false", description: "Partly done: a dash and no line through the label. Screen readers hear \"mixed\"." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "16 or 18px box; the text and the pen follow." },
        { name: "ink", type: "string", default: "var(--su-brand, var(--chart-1))", description: "Colour of the pen: any CSS colour. Keep it at 3:1 against the page." },
        { name: "name / value / disabled / required / aria-invalid / …", type: "input attributes", description: "Everything else goes to the native input, so it submits with forms and validates like any checkbox." },
        { name: "ref / className / style", type: "-", description: "`ref` is the native input; the other two go on the whole." },
      ],
    },
  ],
  handles: [
    "Tick and line are one stroke. On a label of several lines the pen lifts at the end of each and goes on at the start of the next",
    "The line follows the words: it is measured again when they change, wrap, get another font or turn to right-to-left, and is redrawn without moving",
    "From right to left everything is mirrored: the stroke leaves the box on its left and runs to the left",
    "It runs through the middle of the small letters, under the marks above them, so Vietnamese stays readable",
    "Ticking and unticking can be turned round in mid-stroke; fast presses never leave ink behind",
    "Before the page runs, on paper, and where the words cannot be measured, the label has a plain line-through instead",
    "Contrast themes draw the box, the tick and the line in the system's text colour",
  ],
  states: [
    { state: "Ticked", moves: "The pen draws the tick, goes over the edge of the box and along the words; they pale as it passes", timing: "400 to 920 ms, by length" },
    { state: "Unticked", moves: "The ink runs back to where it began", timing: "About half of that" },
    { state: "Pressed", moves: "The box gives a little", timing: "120 ms" },
    { state: "Mixed", moves: "A short dash is drawn", timing: "180 ms" },
    { state: "Invalid", moves: "Red edge and halo, as on the other fields", timing: "-" },
    { state: "Disabled", moves: "Dimmed, ink and all", timing: "-" },
    { state: "Reduced motion, or off screen", moves: "Drawn or gone at once", timing: "-" },
  ],
  worksWith: [
    { slug: "checkbox", title: "Checkbox", note: "For options and settings: nothing is finished there, so nothing is crossed out." },
    { slug: "todo-list", title: "Todo List", note: "For tasks an agent works through by itself: running, failed, and a Done group they move to." },
    { slug: "highlighter", title: "Highlighter", note: "For a mark on a phrase in your own copy. It is not a control and has no state." },
    { slug: "latch-checkbox", title: "Latch Checkbox", note: "The same field as a push-key, for a hardware look." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is an <input type=\"checkbox\"> with a <label>. The line is decoration: screen readers hear \"checked\", not that something is crossed out, so the label should make sense as a task.",
        "Crossed-out words keep the contrast of muted text (4.5:1 on the theme's card) and can be selected and copied.",
        "In a list, leave finished rows where they are, as in the first example. A row that jumps away takes the focus and the next row from under the finger with it.",
      ],
    },
  ],
  whenToUse: ["A short list where ticking means done, and seeing it crossed out is part of the pleasure."],
  whenNotToUse: [
    "Choosing options, filters or consent: a crossed-out label would say the opposite. Use [Checkbox](/docs/checkbox).",
    "Long tables and dense forms: fifty lines of ink are hard to read past.",
    "A phrase in running text: use [Highlighter](/docs/highlighter) with `action=\"strike\"`.",
  ],
};

export default meta;
