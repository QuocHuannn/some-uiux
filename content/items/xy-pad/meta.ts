import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "xy-pad",
  title: "XY Pad",
  description:
    "Two numbers on one surface. Press anywhere to put the point there and drag it; Shift slows the drag for fine moves, Escape puts the point back, Alt+click or Delete resets. Each axis is a real slider underneath, so keyboards and screen readers set both exactly. For pairs that are tuned together: a tone and a length, a light's pan and tilt, a position.",
  section: "Components",
  category: "Forms",
  usedFor: ["Two style dials for generated text or voice", "Light or camera direction in a scene editor", "A position or an offset in a tweak panel", "Any pair of parameters people tune by feel"],
  examples: [
    { title: "XY Pad", controls: ["Size", "sm md", "Grid", "None 2 4 8"], registry: ["xy-pad"] },
    { title: "Ranges and disabled", controls: [], registry: ["xy-pad"] },
  ],
  registry: ["xy-pad"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "{ x: number; y: number }", default: "the centre", description: "Controlled point, or the starting one. defaultValue is also what a reset returns to." },
        { name: "onValueChange", type: "(value) => void", description: "Every change: each move of a drag, each key." },
        { name: "onValueCommit", type: "(value) => void", description: "Once per gesture: on release (or when the system cancels the pointer mid-drag), after a key or a reset. A drag given up with Escape commits nothing." },
        { name: "minX / maxX / minY / maxY", type: "number", default: "0 / 1 / 0 / 1", description: "The ranges of the axes. Y grows upward." },
        { name: "stepX / stepY", type: "number", default: "1/100 of the axis", description: "Values snap to the step grid that starts at the minimum." },
        { name: "largeStepMultiplier", type: "number", default: "10", description: "How many steps Page keys and Shift with an arrow move." },
        { name: "label / aria-label", type: "ReactNode / string", description: "The visible name over the pad, or a name without one. Each axis is read as the name and its axis label." },
        { name: "axisLabels", type: "[string, string]", default: "[\"X\", \"Y\"]", description: "Names of the axes, printed on the edges they grow toward and read by screen readers." },
        { name: "formatX / formatY", type: "(n: number) => string", description: "One axis as text for the readout and aria-valuetext, e.g. \"40%\"." },
        { name: "formatValue", type: "((value) => ReactNode) | false", description: "The readout on the right of the label; false hides it." },
        { name: "grid", type: "number", default: "4", description: "Divisions of the guide grid; 0 for none." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "A 4:3 pad with a smaller label, or a square one." },
        { name: "name", type: "string", description: "Submitted with forms as <name>-x and <name>-y." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the pad and ignores input." },
      ],
    },
  ],
  handles: [
    "A press puts the point under the pointer; the drag that follows moves it by the pointer's travel, a quarter as fast while Shift is held, so a fine move does not jump back when Shift is let go.",
    "Escape during a drag gives it up and puts the point where the press found it; Alt+click and Delete reset to defaultValue.",
    "Two native range inputs carry the axes: left and right move x, up and down move y from either, Page keys and Home/End act on the focused axis, and touch screen readers can swipe each one.",
    "The focused axis lights its crosshair line, and the thumb takes the focus ring.",
    "Snaps every value to its step and keeps it in range, whatever the pointer does past the edges.",
  ],
  states: [
    { state: "Rest", moves: "The thumb sits on the crosshair at the value", timing: "none" },
    { state: "Dragging", moves: "The thumb and lines follow the pointer with no easing; the thumb grows to 110%", timing: "120ms, ease out (the scale)" },
    { state: "Keyboard focus", moves: "Focus ring on the thumb; the focused axis's line takes the accent", timing: "120ms colour" },
    { state: "Disabled", moves: "The pad dims to 50% and takes no input", timing: "none" },
    { state: "Reduced motion", moves: "The thumb keeps its size and the line colour swaps at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "control-panel", title: "Control Panel", note: "Draws an XY pad for every xy entry." },
    { slug: "knob", title: "Knob", note: "One parameter in the same tuning spirit." },
    { slug: "slider", title: "Slider", note: "A single value in a form." },
  ],
  notes: [],
  whenToUse: [
    "Two parameters that are tuned together and read best as one point: a style space, a direction, a position.",
    "A tweak panel where people try things by feel and then settle on exact numbers with the keys.",
  ],
  whenNotToUse: [
    "Two unrelated values: two [Sliders](/docs/slider) say what each one does.",
    "Exact coordinates people type: use [Vector Field](/docs/vector-field).",
  ],
};

export default meta;
