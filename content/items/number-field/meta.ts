import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "number-field",
  title: "Number Field",
  description: "Type a number or step it with buttons and keys. Min, max and step, press-and-hold repeat, and locale formatting for currency, units and percent, parsed back the same way.",
  section: "Components",
  category: "Forms",
  usedFor: ["Seats, quantities and counts", "Budgets and prices in a currency", "Token limits and other large integers", "Model settings such as temperature"],
  examples: [
    { title: "Number Field", controls: [], registry: ["number-field"] },
    { title: "Formats and locales", controls: ["Locale", "en-US de-DE fr-FR ja-JP"], registry: ["number-field"] },
    { title: "In a form", controls: [], registry: ["number-field"] },
  ],
  registry: ["number-field"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number | null", default: "null", description: "The number. null is an empty field." },
        { name: "onValueChange", type: "(value: number | null) => void", description: "Called when the value settles: a step, Enter, or leaving the field. Typing alone does not call it." },
        { name: "min / max", type: "number", description: "Typed values are clamped on commit; the buttons turn off at the ends; Home and End jump there." },
        { name: "step", type: "number", default: "1", description: "Arrow keys and the buttons move by this, on a grid that starts at min (or 0)." },
        { name: "largeStep", type: "number", default: "10 × step", description: "PageUp and PageDown move by this." },
        { name: "formatOptions", type: "Intl.NumberFormatOptions", description: "Currency, unit, percent, fraction digits, accounting sign. Typed text is parsed with the same rules." },
        { name: "locale", type: "string", default: "browser", description: "Separators and symbols: 1,234.5 in en-US, 1.234,5 in de-DE." },
        { name: "stepper", type: '"split" | "stacked" | "none"', default: '"split"', description: "− value + on the sides, small arrows on the right, or no buttons." },
        { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "28, 32 or 36px high, like Input; taller on touch screens." },
        { name: "prefix / suffix", type: "ReactNode", description: "Muted text inside the field, such as a unit the format does not print." },
        { name: "wheel", type: "boolean", default: "false", description: "The mouse wheel steps the value, only while the field has focus." },
        { name: "invalid / disabled / readOnly", type: "boolean", description: "The red ring, no input at all, or a value that can be read and copied but not changed." },
        { name: "name", type: "string", description: "Submits the plain number (not the formatted text) with a form." },
        { name: "incrementLabel / decrementLabel", type: "string", default: '"Increase" / "Decrease"', description: "Names of the buttons for screen readers." },
      ],
    },
  ],
  handles: [
    "Typed text in the field's locale, with or without group separators, currency symbol, unit or percent sign",
    "Text with no number in it: the last value comes back when you leave the field",
    "An empty field (null), and stepping from empty to the start value",
    "Values outside min and max: clamped on commit",
    "Values between steps: the next step goes to the nearer grid point first (3.7 goes up to 4)",
    "Floating-point drift: 0.1 + 0.2 stores 0.3",
    "More digits than the format shows: stored rounded to what you see",
    "Press and hold on a button: one step, a pause, then a steady repeat that stops at the end",
    "Touch: the buttons step without opening the on-screen keyboard",
    "Field: label, hint, error, required and aria-describedby pass through to the input",
  ],
  states: [
    { state: "Focus", moves: "The soft ring of Input appears around the whole field", timing: "180ms, ease out" },
    { state: "Button hover / press", moves: "A light fill under the button", timing: "120ms, ease out" },
    { state: "At min or max", moves: "That button dims and takes no input", timing: "none, at once" },
    { state: "Invalid", moves: "The red ring of Input", timing: "180ms, ease out" },
    { state: "Disabled / read only", moves: "Disabled dims the field; read only keeps it legible with no buttons working", timing: "none, at once" },
    { state: "Reduced motion", moves: "Fills and rings change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "input", title: "Input", note: "Field gives it a label, hint and error; the sizes line up." },
    { slug: "slider", title: "Slider", note: "Pair them when a value needs both a quick drag and an exact entry." },
    { slug: "segmented-control", title: "Segmented control", note: "Pick the unit or currency next to the field." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The field is one Tab stop with role spinbutton. Up and Down move one step, PageUp and PageDown one large step, Home and End jump to min and max when they are set. Enter commits what you typed; Escape brings back the value from before you started typing.",
        "The two buttons are not in the Tab order, as the spinbutton pattern asks: the arrow keys do the same thing. Screen readers still list them, named Increase and Decrease.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "aria-valuenow carries the number and aria-valuetext the formatted text, so a screen reader says \"$2.50\" rather than \"2.5\". aria-valuemin and aria-valuemax are set when min and max are.",
        "Fields that allow negative numbers use the full text keyboard on phones, because the numeric keypad on some phones has no minus key.",
      ],
    },
  ],
  whenToUse: ["An exact number where people know the value they want, such as seats, a budget or a limit.", "Small adjustments around a value, by step, from the keyboard or with the buttons."],
  whenNotToUse: [
    "A rough value in a range where the feel matters more than the digits: use [Slider](/docs/slider).",
    "Codes that only look like numbers, such as a postcode or a card number: use [Input](/docs/input) or [Mask Input](/docs/mask-input).",
  ],
};

export default meta;
