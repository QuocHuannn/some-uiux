import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "latch-checkbox",
  title: "Latch Checkbox",
  description:
    "A checkbox built like a latching push-key: press it and the key sinks past its catch and stays down with an amber mark lit; press again and it springs back up. Mixed holds it half way with a dash. A native checkbox underneath, so forms, labels and screen readers behave as usual.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Checklists where ticking a step should feel like setting something physical (shutdown, pre-flight, handover)",
    "Hardware-styled consoles and device settings beside toggles, dials and DIP switches",
    "Ordinary forms that want the same field behaviour as a checkbox with a more tactile look",
  ],
  examples: [
    { title: "Studio shutdown", controls: ["Size", "Small Medium"], registry: ["latch-checkbox", "segmented-control"] },
    { title: "In a form", controls: [], registry: ["latch-checkbox", "button"] },
  ],
  registry: ["latch-checkbox"],
  props: [
    {
      rows: [
        { name: "checked / defaultChecked", type: "boolean", default: "false", description: "Down or up, controlled or uncontrolled." },
        { name: "onCheckedChange", type: "(checked: boolean) => void", description: "The new state on every press. The native onChange still fires first." },
        { name: "indeterminate", type: "boolean", default: "false", description: "Some of a group: the key rests half way with a dash, and screen readers hear \"mixed\". A press still toggles checked; decide in your handler what that means for the group." },
        { name: "label / description", type: "ReactNode", description: "A real <label> for the input (clicking it presses the key) and a line under it that is announced as the description." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "18 or 22px collar; the label's line height follows it." },
        { name: "name / value / disabled / required / …", type: "input attributes", description: "Everything else goes to the native input, so it submits with forms and validates like any checkbox." },
        { name: "ref", type: "Ref<HTMLInputElement>", description: "The native input." },
      ],
    },
  ],
  handles: [
    "Native checkbox semantics: Space toggles, the label toggles, forms submit `name=value` when checked, `required` validates, and a form reset puts the key back to `defaultChecked`",
    "The key travels past its catch while held (pointer or Space), then latches lower when on or springs back up when off, so every press is felt in both directions",
    "Mixed is a real indeterminate input, set as a DOM property and kept in sync after every render",
    "Focus shows as an outline around the collar, drawn from the input's :focus-visible",
    "The lit mark is a check or a dash, not only a colour; the key's height also says the state",
  ],
  states: [
    { state: "Press", moves: "Key sinks past the catch", timing: "75ms" },
    { state: "Latch", moves: "Key settles slightly lower, mark lights", timing: "120ms ease-out" },
    { state: "Release", moves: "Key springs back up with a small overshoot, mark goes dark", timing: "280ms spring" },
    { state: "Mixed", moves: "Key half way down, dash lit", timing: "120ms" },
    { state: "Disabled", moves: "Dimmed, the key does not move", timing: "none" },
    { state: "Reduced motion", moves: "Key jumps between heights", timing: "instant" },
  ],
  worksWith: [
    { slug: "checkbox", title: "Checkbox", note: "The plain checkbox for long ordinary forms." },
    { slug: "toggle-lever", title: "Toggle Lever", note: "An on/off that takes effect at once rather than on submit." },
    { slug: "dip-switch", title: "DIP Switch", note: "Many small bits that read as one number." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The control is an <input type=\"checkbox\"> stretched invisibly over the key, so assistive technology, autofill, form libraries and browser validation see a normal checkbox. The collar has a 3:1 outline against the page and the lit mark meets 3:1 against the key in both themes. In high contrast (forced colours) modes the system draws the native box in place of the key.",
        "For a select-all key, pass `indeterminate` when some children are checked and point `aria-controls` at the children's container, as in the Studio shutdown example.",
      ],
    },
  ],
  whenToUse: ["A checkbox in a screen with a hardware feel, or a checklist where each tick should feel set."],
  whenNotToUse: [
    "Dense data forms and tables: use [Checkbox](/docs/checkbox), which is smaller and quieter.",
    "A setting that applies at once: use [Switch](/docs/switch) or [Toggle Lever](/docs/toggle-lever).",
  ],
};

export default meta;
