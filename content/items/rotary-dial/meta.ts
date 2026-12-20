import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "rotary-dial",
  title: "Rotary Dial",
  description:
    "A ring of labels that turns under a fixed pointer, like a mode dial or a decoder wheel. Drag it round and it clicks to the nearest label with a small overshoot, tap a label to bring it up, or use the arrow keys and the wheel. A fixed outer ring can be read against it for conversions and ciphers.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Picking one of a handful of modes or programs where a physical dial suits the product: devices, studios, games",
    "Reading one scale against another: a cipher, a unit or size conversion, a time zone ring",
    "A tactile alternative to a segmented control when there are 6-30 short options",
  ],
  examples: [
    { title: "Rotary dial", controls: [], registry: ["rotary-dial"] },
    { title: "Cipher wheel", controls: [], registry: ["rotary-dial", "input"] },
  ],
  registry: ["rotary-dial"],
  props: [
    {
      rows: [
        { name: "items", type: "readonly string[]", description: "Labels on the turning ring, clockwise. Short codes read best; the font shrinks to fit the count." },
        { name: "value / defaultValue", type: "number", default: "0", description: "Index of the label under the pointer, controlled or not." },
        { name: "onValueChange", type: "(index: number) => void", description: "Called as the dial passes each label, while dragging too." },
        { name: "outerItems", type: "readonly string[]", description: "A fixed outer ring read against the turning one." },
        { name: "size", type: "number", default: "260", description: "Diameter in px; the dial never grows wider than its container." },
        { name: "renderCenter", type: "(item, index) => ReactNode", description: "Hub content. Default: the current label." },
        { name: "pageStep", type: "number", default: "5", description: "Labels moved by Page Up and Page Down." },
        { name: "valueText", type: "(item, index) => string", description: "What a screen reader says for the value. Default: the label." },
        { name: "disabled", type: "boolean", default: "false", description: "Dimmed, out of the tab order, ignores input." },
        { name: "aria-label", type: "string", default: "\"Dial\"", description: "Name the choice (\"Firing program\")." },
      ],
    },
  ],
  handles: [
    "Dragging follows the finger round the centre and adds up small steps, so crossing the left edge never jumps; letting go clicks to the nearest label on a spring",
    "The ring's angle never wraps, so every change, from keys, the wheel or the app, turns the short way round",
    "A tap on the ring brings the tapped label to the pointer; taps on the hub and the fixed outer ring are ignored",
    "The wheel turns it only once the dial has focus, so scrolling the page past it never gets stuck",
    "A mouse released outside the window or a lost capture still ends the drag and settles on a label",
  ],
  states: [
    { state: "Drag", moves: "Ring follows the pointer round", timing: "live" },
    { state: "Release / key / wheel / tap", moves: "Turns to the label with a small overshoot", timing: "spring, ~700ms" },
    { state: "Disabled", moves: "Dimmed; no input", timing: "instant" },
    { state: "Reduced motion", moves: "Short ease, no overshoot", timing: "120ms" },
  ],
  worksWith: [
    { slug: "knob", title: "Knob", note: "A continuous value on the same kind of round control." },
    { slug: "segmented-control", title: "Segmented Control", note: "The plain choice for two to five options." },
    { slug: "arc-picker", title: "Arc Picker", note: "Words on a curve that scrolls rather than turns." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The dial is a slider: arrow keys move one label (Right and Up clockwise), Page Up and Page Down move pageStep, Home and End jump to the first and last. The value is spoken as the label or your valueText, so give codes a readable name (\"Glaze, 1240 °C\"). The drawing is hidden from assistive tech; the hub repeats the value for sighted readers.",
      ],
    },
  ],
  whenToUse: ["A small set of short options where turning a dial is part of the product's feel, or two scales read against each other."],
  whenNotToUse: [
    "A number in a range: use [Knob](/docs/knob) or [Slider](/docs/slider).",
    "Long or many options: use [Select](/docs/select) or [Combobox](/docs/combobox).",
  ],
};

export default meta;
