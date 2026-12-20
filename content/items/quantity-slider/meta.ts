import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "quantity-slider",
  title: "Quantity Slider",
  description:
    "How much to order, set three ways at once: a − value + field for exact amounts, a slider with labelled stops for quick ones, and an optional unit switch (grams or kilos, tins or cases) that keeps the amount and snaps it to the new step. The total rolls beside it and is announced once the value settles.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Goods sold by weight, length or volume, where people think in grams one moment and kilos the next",
    "Bulk and wholesale orders: singles or cases, seats or packs, with the price following along",
    "Any order line where both a quick rough amount and an exact one matter",
  ],
  examples: [
    { title: "Quantity slider", controls: [], registry: ["quantity-slider"] },
    { title: "Cases and singles", controls: [], registry: ["quantity-slider"] },
  ],
  registry: ["quantity-slider"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number", description: "The amount in base units (grams, tins). Switching units never changes it beyond snapping." },
        { name: "onValueChange", type: "(value: number) => void", description: "Called with the amount in base units." },
        { name: "min / max / step", type: "number", default: "1 / 100 / 1", description: "Limits and step in base units. Each unit rounds the limits inward to its own step." },
        { name: "unitPrice", type: "number", description: "Price of one base unit. Without it there is no total." },
        { name: "formatTotal / formatValue", type: "(n: number) => string", description: "Total text (default US dollars) and numbers in marks and spoken values." },
        { name: "units", type: "{ id; label; factor; step? }[]", description: "Units to switch between; `factor` is how many base units one holds. Two or more show the switch." },
        { name: "unit / defaultUnit / onUnitChange", type: "string", description: "The selected unit, controlled or not." },
        { name: "ticks", type: "number", default: "5", description: "Labelled stops under the slider; 0 hides them." },
        { name: "disabled", type: "boolean", default: "false", description: "Locks the field, slider and switch." },
        { name: "name", type: "string", description: "Submits the amount in base units through a hidden input." },
        { name: "label / totalLabel", type: "ReactNode", default: "\"Quantity\" / \"Total\"", description: "Texts beside the field and the total." },
      ],
    },
  ],
  handles: [
    "The field, the slider and the switch share one amount in base units, so every part always agrees",
    "Switching units keeps the amount and snaps it to the new unit's step (260 g becomes 0.25 kg)",
    "The limits are rounded inward to each unit's step, so the slider never offers an amount outside min and max",
    "The total rolls digit by digit and is announced once the value has settled for 600ms, never on every drag step",
  ],
  states: [
    { state: "Step / type / drag", moves: "Field, slider and total follow", timing: "live" },
    { state: "Total change", moves: "Digits roll", timing: "travel tier" },
    { state: "Unit switch", moves: "Indicator slides; value re-snaps", timing: "spring" },
    { state: "Disabled", moves: "Dimmed field, slider and switch", timing: "instant" },
  ],
  worksWith: [
    { slug: "quantity-morph", title: "Quantity Morph", note: "A compact Add → stepper pill for small counts in a list." },
    { slug: "number-field", title: "Number Field", note: "Just the field, without the slider or total." },
    { slug: "checkout", title: "Checkout", note: "Where the order line goes next." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a labelled spin button with named − and + buttons, the slider speaks the value with its unit, and the unit switch is a radio group. A polite status says the amount and total once it stops changing, so dragging does not flood a screen reader.",
      ],
    },
  ],
  whenToUse: ["Ordering an amount that people may want to set roughly or exactly, often in more than one unit."],
  whenNotToUse: [
    "A small count on a product card or cart row: use [Quantity Morph](/docs/quantity-morph).",
    "A plain number with no price or unit: use [Number Field](/docs/number-field) or [Slider](/docs/slider).",
  ],
};

export default meta;
