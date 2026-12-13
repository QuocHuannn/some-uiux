import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "parameter-slider",
  title: "Parameter Slider",
  description: "Numbers an agent proposes in its reply, on sliders the person can tune before they apply: a temperature, a budget, a discount. The proposal stays as a tick on each track, a moved value says what it was, Reset returns to the proposal, and Apply sends every value and leaves a receipt of what changed.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Model or tool settings an agent suggests", "A discount, budget or limit to confirm", "Thresholds for an alert or a filter", "Any number the person should own before it is used"],
  examples: [
    { title: "Parameter Slider", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["parameter-slider"] },
    { title: "Applied, in a past turn", controls: [], registry: ["parameter-slider"] },
  ],
  registry: ["parameter-slider"],
  props: [
    {
      rows: [
        { name: "paramsrequired", type: "ParameterSpec[]", default: "required", description: "{ id, label, min, max, step?, value, unit?, precision?, description?, disabled? }. `value` is the proposal; a value outside min to max is clamped." },
        { name: "title / description", type: "ReactNode", description: "What the numbers are for." },
        { name: "value / defaultValue / onValueChange", type: "Record<id, number>", description: "The tuned values. A missing id uses the proposal." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The values were applied: the card lists them, with the proposal struck through where it changed." },
        { name: "onSubmit", type: "(values) => void | Promise<unknown>", description: "Sends every value. A promise keeps Apply busy and the sliders locked; a rejection keeps the card open with the reason." },
        { name: "submitLabel / submittedLabel", type: "string", default: '"Apply" / "Applied"', description: "The button and the receipt line." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking changes"', description: "Read only with no actions." },
        { name: "formatParameter / proposedValues", type: "functions", description: "The number as the card writes it (precision and unit), and the proposal as a values object." },
      ],
    },
  ],
  handles: [
    "Uses the kit's Slider for each number: drag, click the track, arrows, PageUp and PageDown, Home and End.",
    "Keeps the proposal visible as a tick on the track, and once a value moves shows \"was\" with the proposal beside it.",
    "Counts the changes in the footer and resets them all at once, keeping keyboard focus on a slider.",
    "Shows a slow send on Apply, locks the sliders while it runs, and keeps the card open with the reason when it fails.",
    "Ends in a receipt of every value, with the proposal struck through where it changed, read once by a polite live region.",
  ],
  states: [
    { state: "Move a slider", moves: "The value and \"was\" update as it moves", timing: "Instant" },
    { state: "Reset", moves: "Every thumb returns to its tick", timing: "180ms, ease-out" },
    { state: "Sending", moves: "Apply shows a spinner, the sliders lock", timing: "Until the promise settles" },
    { state: "Applied", moves: "The sliders give way to the list of values", timing: "Instant" },
    { state: "Reduced motion", moves: "Thumbs jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "The control each row is built on." },
    { slug: "preferences-panel", title: "Preferences Panel", note: "On, off and choice settings in the same kind of card." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent suggests numbers the person should check or adjust before they take effect.",
    "Tuning that is easier by feel on a track than by typing a value.",
  ],
  whenNotToUse: [
    "Switches and choices: use [Preferences Panel](/docs/preferences-panel).",
    "One number in a form you build yourself: use [Slider](/docs/slider).",
  ],
};

export default meta;
