import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "vector-field",
  title: "Vector Field",
  description:
    "Two to four numbers as one settings row: an export size, a padding, a scale. Each axis is a scrubbable field (drag its letter, Shift coarser, Alt finer, or type a value or a sum), and an optional link keeps the axes' proportions from the moment it is pressed, so scaling the width scales the height.",
  section: "Components",
  category: "Forms",
  usedFor: ["Width and height with a kept ratio", "Padding or margin on four sides", "Scale, offset or position in an editor", "A small set of numbers that belong together"],
  examples: [{ title: "Vector Field", controls: ["Layout", "Inline Stack", "Size", "sm md"], registry: ["vector-field"] }],
  registry: ["vector-field"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number[]", default: "[0, 0]", description: "One number per axis, two to four. A double click on an axis letter returns it to its defaultValue." },
        { name: "onValueChange", type: "(value: number[]) => void", description: "Every change of any axis, as the whole vector." },
        { name: "onValueCommit", type: "(value: number[]) => void", description: "Once a change settles: a scrub ends, a typed value is applied, a key step lands." },
        { name: "min / max / step", type: "number", default: "none / none / 1", description: "Shared by every axis; linked axes are put back on the step grid and in the range." },
        { name: "axes", type: "string[]", default: "[\"X\", \"Y\", \"Z\", \"W\"]", description: "The letters of the axes, which are also the scrub handles." },
        { name: "unit", type: "string", description: "The unit after each number, e.g. \"px\"." },
        { name: "linkable", type: "boolean", default: "false", description: "Shows the link toggle that keeps proportions." },
        { name: "linked / defaultLinked / onLinkedChange", type: "boolean / (linked) => void", description: "The link state, controlled or not." },
        { name: "label / aria-label", type: "ReactNode / string", description: "The row's name; each axis is read as the name and its letter (\"Export size W\")." },
        { name: "layout", type: "\"inline\" | \"stack\"", default: "\"stack\"", description: "Label beside the axes from 420px of width (each axis needs room for its number), or always above." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "28 or 32px fields." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the row and ignores input." },
      ],
    },
  ],
  handles: [
    "Every axis is the kit's Scrub Input: drag the letter sideways (pointer lock with a mouse, rubber band at the limits), type a value or arithmetic such as 1200/2, step with the arrows, Escape restores what was being typed.",
    "The link is a pressed toggle; while it is on, changing one axis scales the others by the same ratio from the proportions they had when it was pressed. An axis that was 0 when linked moves alone.",
    "Linked axes are snapped to the step and clamped to the range, so a kept ratio never produces 133.3333 px.",
    "Lays the label beside the axes from 420px of width and stacks it below that, so one row fits a sidebar and a phone.",
  ],
  states: [
    { state: "Rest", moves: "One field per axis; the link is muted when off and tinted with the accent when on", timing: "none" },
    { state: "Scrubbing", moves: "The field's ring darkens and the number follows the pointer", timing: "120ms ring" },
    { state: "Linked change", moves: "The other axes jump to their scaled values with the edited one", timing: "none" },
    { state: "Disabled", moves: "Fields and link dim and take no input", timing: "none" },
    { state: "Reduced motion", moves: "No ring transition", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scrub-input", title: "Scrub Input", note: "One number with the same scrubbing and typing." },
    { slug: "control-panel", title: "Control Panel", note: "Draws a vector field for every vector entry." },
    { slug: "ratio-frame", title: "Ratio Frame", note: "A size with a preview frame and preset ratios." },
  ],
  notes: [],
  whenToUse: [
    "Numbers that are edited as one value: a size, a set of sides, a 3D scale.",
    "An inspector or tweak panel where people scrub to explore and type to finish.",
  ],
  whenNotToUse: [
    "A single number: use [Scrub Input](/docs/scrub-input) or [Number Field](/docs/number-field).",
    "Choosing an export shape from presets: [Ratio Frame](/docs/ratio-frame) shows the shape.",
  ],
};

export default meta;
