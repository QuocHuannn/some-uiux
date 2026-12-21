import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "angle-field",
  title: "Angle Field",
  description:
    "An angle as a settings row: a small dial that goes all the way round, beside an input in degrees. Press the dial to point it, drag around it with Shift for fine turns, and Escape to give the drag up; the keys step past 359° back to 0°. Compass (0° up, clockwise) or maths (0° right, counter-clockwise) convention, for gradient directions, headings, rotations and phases.",
  section: "Components",
  category: "Forms",
  usedFor: ["Gradient and shadow direction in a style panel", "A heading or wind direction", "Rotation of a label, layer or sticker", "Any setting that wraps at a full turn"],
  examples: [
    { title: "Angle Field", controls: ["Size", "sm md", "Layout", "Inline Stack"], registry: ["angle-field"] },
    { title: "Compass and maths conventions", controls: [], registry: ["angle-field"] },
  ],
  registry: ["angle-field"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number", default: "0", description: "Degrees from 0 up to (not) 360. defaultValue is also what a reset returns to." },
        { name: "onValueChange", type: "(value: number) => void", description: "Every change: each move of a drag, each key, each typed value." },
        { name: "onValueCommit", type: "(value: number) => void", description: "Once per gesture: on release (or when the system cancels the pointer mid-drag), after a key, a reset or a typed value. A drag given up with Escape commits nothing." },
        { name: "step / largeStep", type: "number", default: "1 / 15", description: "Arrow keys move a step; Shift+arrow and Page keys a large step. Every value snaps to the step and wraps." },
        { name: "convention", type: "\"compass\" | \"math\"", default: "\"compass\"", description: "Where 0° points and which way angles turn: up and clockwise (CSS gradients, headings), or right and counter-clockwise." },
        { name: "label / aria-label", type: "ReactNode / string", description: "Names the dial and the input (\"Gradient direction in degrees\")." },
        { name: "layout", type: "\"inline\" | \"stack\"", default: "\"inline\"", description: "The label beside the dial, or above it." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "32 or 40px dial (44px on touch screens)." },
        { name: "input", type: "boolean", default: "true", description: "The typed degrees input beside the dial." },
        { name: "formatValue", type: "(value: number) => string", default: "\"135°\"", description: "The angle for screen readers, e.g. \"300°, north-west\"." },
        { name: "name", type: "string", description: "Submitted with forms as a hidden input." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the row and ignores input." },
      ],
    },
  ],
  handles: [
    "A press on the dial points the needle at the pointer; the drag that follows turns it by the pointer's travel round the centre, a quarter as fast with Shift. A press on the hub keeps the angle and only starts the drag.",
    "Escape during a drag gives it up and puts the angle back; Alt+click and Delete reset to defaultValue.",
    "Arrows step, Shift+arrow and Page keys take a large step, Home is 0° and End the last step before 360°; every step wraps, so 359° + 1 is 0°.",
    "The input takes a typed number (with or without °, a comma as the decimal mark), wraps it, applies it on Enter or blur and restores on Escape; up and down step it in place. Text with no number turns the ring red.",
    "A role=\"slider\" dial with aria-valuetext from formatValue, named by the label.",
  ],
  states: [
    { state: "Rest", moves: "The needle and a light sector from 0° show the angle", timing: "none" },
    { state: "Dragging", moves: "Needle and sector follow the pointer with no easing", timing: "none" },
    { state: "Refused entry", moves: "Enter on text with no number keeps it in the input with a destructive border to correct; the next edit, Escape or leaving the input clears it", timing: "none" },
    { state: "Disabled", moves: "The row dims to 50% and takes no input", timing: "none" },
    { state: "Reduced motion", moves: "Nothing animates in the first place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "control-panel", title: "Control Panel", note: "Draws an angle field for every angle entry." },
    { slug: "compass", title: "Compass", note: "A large, damped bearing dial for a page's main control." },
    { slug: "knob", title: "Knob", note: "A parameter that stops at both ends." },
  ],
  notes: [],
  whenToUse: [
    "A direction or rotation in a dense panel, where the dial shows the angle at a glance and the input takes an exact one.",
    "Values that wrap at a full turn, so a step past the top should come back round instead of stopping.",
  ],
  whenNotToUse: [
    "A value with real ends (a volume, a temperature): use a [Knob](/docs/knob) or a [Slider](/docs/slider).",
    "A heading that is the page's centrepiece: [Compass](/docs/compass) gives it room and character.",
  ],
};

export default meta;
