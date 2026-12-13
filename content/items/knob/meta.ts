import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "knob",
  title: "Knob",
  description:
    "A rotary control for one parameter: turn it around its centre or drag up and down, hold Shift for fine moves, use the wheel or the keys, and double-click to reset. The arc can grow from a centre (pan, pitch), the scale can be logarithmic (frequency), marks can carry labels, and the value can be typed. Compact where a row of sliders would not fit: voice settings, an equalizer, generation parameters.",
  section: "Components",
  category: "Forms",
  usedFor: ["Voice settings (stability, speed, pitch)", "Equalizer and audio effects", "Generation parameters in a dense panel", "Mixer and DAW-style controls"],
  examples: [
    { title: "Knob", controls: ["Size", "sm md lg xl", "Drag", "Around Up and down", "Value", "Always On turn Hidden"], registry: ["knob"] },
    { title: "Marks, log scale and typed values", controls: [], registry: ["knob", "switch"] },
  ],
  registry: ["knob"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number", default: "the middle of the travel", description: "Controlled value, or the starting one. defaultValue is also what a reset returns to." },
        { name: "onValueChange", type: "(value: number) => void", description: "Every change: while turning, per key and per wheel notch." },
        { name: "onValueCommit", type: "(value: number) => void", description: "Once per gesture: on release, after a key, a reset or a typed value, or 300ms after the wheel stops. Good for saving." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Values snap to the step grid that starts at min." },
        { name: "largeStep", type: "number", default: "10 × step", description: "PageUp / PageDown and Shift with an arrow." },
        { name: "scale", type: "\"linear\" | \"log\"", default: "\"linear\"", description: "\"log\" spreads a wide range by ratio, so 20 Hz to 20 kHz turns evenly; keys and the wheel then move 1% (10% large) of the travel. Needs min > 0." },
        { name: "anchor", type: "number", default: "min", description: "Where the arc grows from: 0 on a −12…+12 pitch, 1 on a 0.5…2× speed." },
        { name: "dragMode", type: "\"circular\" | \"vertical\"", default: "\"circular\"", description: "Follow the pointer around the dial, or turn it by dragging up and down (180px for the whole range)." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\" | \"xl\"", default: "\"md\"", description: "40, 48, 64 or 96px dial." },
        { name: "marks", type: "(number | { value, label? })[]", description: "Ticks around the dial; labelled ones print their label. Ticks inside the arc take the accent." },
        { name: "valueLabel", type: "\"auto\" | \"always\" | \"hidden\"", default: "\"auto\"", description: "The line under the dial: the label, swapped for the value while the knob is hovered, turned or focused (auto); the value under the label (always); or the label only." },
        { name: "editable", type: "boolean", default: "false", description: "Type the value: Enter or F2 on the knob, or a double click on the value. Enter applies, Escape cancels, text with no number is refused and the range is announced." },
        { name: "formatValue", type: "(v: number) => string", default: "String", description: "Text for the readout and screen readers (aria-valuetext), e.g. \"2.4 kHz\"." },
        { name: "parseValue", type: "(text: string) => number | null", description: "Reads typed text. Default: the first number, with k for thousands: \"2.5k\", \"-6 dB\", \"1,5\"." },
        { name: "wheel", type: "boolean | \"focus\"", default: "\"focus\"", description: "Wheel steps while the knob has focus, whenever the pointer is over it (true), or never. The page does not scroll while the wheel turns a knob." },
        { name: "label", type: "ReactNode", description: "Visible name under the dial; it names the slider for screen readers." },
        { name: "aria-label", type: "string", description: "Name when there is no label." },
        { name: "name", type: "string", description: "Submitted with forms as a hidden input." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the knob and ignores input." },
      ],
    },
  ],
  handles: [
    "Turns with the pointer around its centre (a small hub in the middle is ignored, so crossing it does not jump), or up and down; Shift moves four times finer; Escape gives the drag up and puts the value back.",
    "A double click or double tap, Alt+click, and Delete or Backspace reset to defaultValue (the middle when none is given).",
    "Arrows move one step, PageUp/PageDown and Shift+arrow ten, Home/End jump to the ends; the wheel steps while focused and keeps the page from scrolling.",
    "Draws the arc from anchor to the value, so a bipolar parameter reads from its centre; marks inside the arc take the accent.",
    "Logarithmic scale for wide ranges, with keys and the wheel moving a share of the travel and never less than one step.",
    "A role=\"slider\" with aria-valuetext from formatValue, its name from the label, and a hidden input for forms.",
  ],
  states: [
    { state: "First render", moves: "Nothing; the arc and the cap paint at the value", timing: "none" },
    { state: "Turning", moves: "The cap and the arc follow the pointer with no easing; the cap grows to 104%", timing: "120ms, ease out (the scale)" },
    { state: "Value line (auto)", moves: "The label fades out and the value in while the knob is hovered, focused or turned", timing: "120ms, ease out" },
    { state: "Typing a value", moves: "The value line becomes a small field; a refused entry turns its ring red", timing: "none, at once" },
    { state: "Disabled", moves: "The knob dims to 50% and takes no input", timing: "none" },
    { state: "Reduced motion", moves: "The value line swaps and the cap stays its size", timing: "0ms" },
  ],
  worksWith: [
    { slug: "fader", title: "Fader", note: "A linear control in the same style, for a gain or a mix." },
    { slug: "slider", title: "Slider", note: "A plain horizontal value or range in a form." },
    { slug: "number-field", title: "Number Field", note: "Exact numbers with steppers." },
  ],
  notes: [],
  whenToUse: [
    "Several parameters side by side in little room: voice or audio settings, an equalizer, model parameters in a dense panel.",
    "A bipolar value read from a centre (pan, pitch, a speed around 1×).",
  ],
  whenNotToUse: [
    "A single setting in an ordinary form: a [Slider](/docs/slider) is easier to read and to hit.",
    "An exact number people type more than they tune: use [Number Field](/docs/number-field).",
  ],
};

export default meta;
