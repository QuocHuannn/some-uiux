import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stretch-number",
  title: "Stretch Number",
  description:
    "A number input you pull by the number itself. The digits get wider as the value grows and bend from one into the next; beyond the limit they strain, glow and spring back. Currencies, units, percentages and decimals by locale, arrow keys, and a text field for typing.",
  section: "Components",
  category: "Forms",
  usedFor: ["The one number a page is about: a budget, a goal, an amount to give", "A calculator on a landing page", "A setting people like to play with"],
  examples: [
    { title: "Stretch Number", controls: [], registry: ["stretch-number"] },
    { title: "Units, decimals and below zero", controls: [], registry: ["stretch-number"] },
  ],
  registry: ["stretch-number"],
  props: [
    {
      title: "StretchNumber",
      rows: [
        { name: "label", type: "ReactNode", default: "required", description: "The words over the number, and its accessible name." },
        { name: "value / defaultValue", type: "number", default: "- / min", description: "Controlled or not. A value outside the limits is shown at the limit. If a controlled value does not follow, the digits stay and the number springs back. A pull that is cancelled gives back exactly the number it began with, on a step or not." },
        { name: "onValueChange", type: "(value: number) => void", description: "Every new number, also while pulling." },
        { name: "onValueCommit", type: "(value: number) => void", description: "Once per finished change: let go, a key, a typed number. For saving." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Steps count from min; max can always be reached. Any step, 0.1 or 250." },
        { name: "format", type: "Intl.NumberFormatOptions", description: "A currency, a unit, a percentage, your own number of decimals. Without it the decimals follow the step." },
        { name: "locale", type: "string", default: "\"en-US\"", description: "Decides the separators and where the currency stands. The digits themselves are always 0 to 9." },
        { name: "glow", type: "string", default: "var(--chart-5)", description: "The colour it takes on when it is pulled past the end." },
        { name: "name / disabled", type: "string / boolean", description: "Sends the number with a form; turns the control off." },
        { name: "labels", type: "Partial<StretchNumberLabels>", description: "type (the pencil's name) and invalid (when what was typed is no number)." },
      ],
    },
  ],
  handles: [
    "Take it anywhere: its far side follows the hand from where it was, without a jump. Press beside it and it comes to you.",
    "Reads a typed number in the way of the locale: 1.450,50, 1,450.50, 1 450, € 1450 or 25 %. Outside the limits it goes to the nearest one and gives a knock.",
    "Every digit is one line with the same number of points, drawn at the width it has, so stems keep their weight and nothing is a scaled font.",
    "A long currency or unit name is set smaller, so the digits keep their room.",
    "Escape, a lost pointer or leaving the window in the middle of a pull puts the first number back.",
    "In right-to-left pages the number stands on the right and is pulled to the left; the arrow keys follow.",
  ],
  states: [
    { state: "Pulling", moves: "The far side follows the hand; each digit pulls the next, and the number leans back", timing: "stiff spring" },
    { state: "Counting", moves: "A digit bends into the next one; a new place grows in", timing: "about 150ms" },
    { state: "Past the end", moves: "It gives way less and less, gets thin and takes on the glow", timing: "while held" },
    { state: "Let go", moves: "It springs back to its number", timing: "about 500ms" },
    { state: "Key against a limit", moves: "A short knock", timing: "about 400ms" },
    { state: "First time in view", moves: "It opens to its number once", timing: "about 500ms" },
    { state: "Reduced motion", moves: "The number changes and has its width at once; no lean, no glow, no knock", timing: "0ms" },
  ],
  worksWith: [
    { slug: "animated-number", title: "Animated Number", note: "For the result that follows from it." },
    { slug: "form-field", title: "Form Field", note: "For the other, quieter fields around it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A slider with its limits, its number and the formatted text (\"$480\"). Arrow keys go a step, Page Up and Page Down a tenth of the way, Home and End to the limits.",
        "The pencil button, Enter, a double click or just typing a digit opens a text field in place of the number. Enter takes it, Escape leaves it as it was, and the focus goes back to the slider.",
      ],
    },
  ],
  whenToUse: ["One number carries the page and getting it roughly right by hand is part of the fun."],
  whenNotToUse: ["Several settings in a form: use [Slider](/docs/slider) or [Elastic Slider](/docs/elastic-slider).", "Dense tool panels: use [Scrub Input](/docs/scrub-input).", "An exact number people already know: use a plain field."],
};

export default meta;
