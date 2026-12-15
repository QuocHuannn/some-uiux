import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scrub-input",
  title: "Scrub Input",
  description: "A compact number field for inspectors: drag the label sideways to scrub, or click in and type an exact value, arithmetic such as 12*2 or a value with a unit such as 50%. Shift and Alt change the step, and the field strains past its limits.",
  section: "Components",
  category: "Forms",
  usedFor: ["Position, size and rotation in a canvas inspector", "Opacity, radius and spacing in a style panel", "Model settings tuned by feel, then by number", "Values typed with mixed units"],
  examples: [
    { title: "Scrub Input", controls: ["Size", "md sm", "State", "Default Read only Disabled"], registry: ["scrub-input"] },
    { title: "Arithmetic and units", controls: ["Pointer lock", "On Off"], registry: ["scrub-input"] },
  ],
  registry: ["scrub-input"],
  props: [
    {
      rows: [
        { name: "label", type: "ReactNode", description: "Text or a 14px icon; it is also the drag handle. An icon needs aria-label on the field. Required." },
        { name: "value / defaultValue", type: "number", default: "0", description: "The number." },
        { name: "onValueChange", type: "(value, { source, unit }) => void", description: "Every change, each step of a drag included. source is \"scrub\", \"type\", \"key\" or \"reset\"." },
        { name: "onValueCommit", type: "(value, { source, unit }) => void", description: "Once a change settles: the drag ends, Enter or leaving commits typing, a key step lands." },
        { name: "min / max", type: "number", default: "-Infinity / Infinity", description: "Clamped on every change; dragging past a limit stretches the field instead." },
        { name: "step / fineStep / coarseStep", type: "number", default: "1 / step ÷ 10 / step × 10", description: "Plain, Alt and Shift steps for keys and drags. A Shift key step lands on the coarse grid (13 goes to 20)." },
        { name: "precision", type: "number", default: "decimals of fineStep", description: "Decimal places kept." },
        { name: "pixelsPerStep", type: "number", default: "2", description: "Pointer travel for one step." },
        { name: "wrap", type: "boolean", default: "false", description: "Wrap from max to min, as an angle does (370° is 10°). Needs both limits." },
        { name: "unit / defaultUnit / units / onUnitChange", type: "string / string[]", description: "The unit after the number. Two or more units make it a button that cycles them, and a typed value may carry any of them." },
        { name: "resetValue", type: "number", description: "A double click on the label returns here." },
        { name: "track", type: "boolean", default: "true with both limits", description: "A quiet fill for where the value sits between min and max." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "28 or 32px high, taller on touch screens." },
        { name: "pointerLock", type: "boolean", default: "true", description: "Locks a mouse pointer during a drag; a stand-in cursor wraps at the window edges." },
        { name: "invalid / disabled / readOnly", type: "boolean", description: "The red ring; no input; or a value that can be read and copied but not changed." },
      ],
    },
  ],
  handles: [
    "Arithmetic in the field: + - * / and parentheses, × and ÷, a comma as the decimal point",
    "Units typed with the value (50%, 45deg, 2rem), switching the unit when it is one of `units`",
    "Text that is not a number: the field shakes, rings red for a moment and keeps the last value",
    "A press on the label that does not move: it focuses the field and selects the value",
    "Dragging past min or max: rubber band resistance, a short relax when you turn back, and a spring home on release",
    "Escape during a drag: the value goes back to where the drag started",
    "Wrap around for angles, and the coarse Shift grid for arrow keys",
    "Touch: a sideways drag scrubs, a vertical swipe still scrolls the page",
    "A lost window during a drag (an alert, another tab) ends the drag where it was",
  ],
  states: [
    { state: "Hover", moves: "The hairline darkens; the label turns to ink and the cursor says it can be dragged", timing: "120ms, ease out" },
    { state: "Focus", moves: "The surface lifts to the card fill with the soft ring of Input", timing: "120ms, ease out" },
    { state: "Scrubbing", moves: "The fill follows the pointer 1:1; Shift or Alt shows a ×10 or ×0.1 tag", timing: "per frame" },
    { state: "Past a limit", moves: "The surface stretches toward the push (12px at most) and the number leans half as far, then springs back", timing: "glide spring" },
    { state: "Typed or stepped value", moves: "The fill glides to the new place", timing: "glide spring" },
    { state: "Unit change", moves: "The new unit rises 4px into place", timing: "180ms, ease out" },
    { state: "Invalid entry", moves: "A sideways kick and a red ring for 0.9s", timing: "glide spring" },
    { state: "Reduced motion", moves: "No stretch, kick or glide: values and rings change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "number-field", title: "Number Field", note: "The form version: a visible label, stepper buttons and locale formatting." },
    { slug: "slider", title: "Slider", note: "When where the value sits in its range matters more than the digits." },
    { slug: "color-picker", title: "Color picker", note: "Opacity and channel values next to the picker in a style panel." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The field is one Tab stop with role spinbutton. Up and Down step, with Shift ten times coarser and Alt ten times finer; Home and End jump to min and max when they are set. Enter commits typing and keeps the value selected for the next entry; Escape brings back the value from before you typed. The unit button, when there are several units, is its own Tab stop.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "aria-valuetext reads the value with its unit in words (\"50 percent\", \"45 degrees\"). A label that is an icon needs aria-label (or aria-labelledby) on the field; the icon itself is hidden from screen readers.",
        "Pointer lock is only requested for a mouse drag and only after the pointer has moved 3px, so a click never locks. The stand-in cursor is decorative.",
      ],
    },
  ],
  whenToUse: ["Dense inspectors and property panels where people both drag to feel a value and type an exact one.", "Values with units that people type mixed, or arithmetic they would otherwise do in their head."],
  whenNotToUse: [
    "A normal form field with a visible label: use [Number Field](/docs/number-field).",
    "A value whose place in a range matters more than the number: use [Slider](/docs/slider).",
    "Money: use [Money Input](/docs/money-input).",
  ],
};

export default meta;
