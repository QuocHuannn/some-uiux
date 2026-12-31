import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "drafting-ruler",
  title: "Drafting Ruler",
  description: "A frosted ruler that lies over any picture, plan or canvas. Slide it by its body, turn it by the hole in its middle, and draw a line along either edge while the length counts along. Every line keeps its length on it, any scale and unit works, and all of it can be typed as well.",
  section: "Components",
  category: "Forms",
  usedFor: ["Measuring on a floor plan, a map or a site photo", "Sizes of a product, taken off its picture", "Marking distances on a scan, a pattern or a sketch"],
  examples: [
    { title: "Drafting Ruler", controls: [], registry: ["drafting-ruler"] },
    { title: "A floor plan, in metres", controls: [], registry: ["drafting-ruler"] },
    { title: "A sheet to draw on", controls: ["Flat, Upright, Diagonal"], registry: ["drafting-ruler", "button"] },
  ],
  registry: ["drafting-ruler"],
  props: [
    {
      rows: [
        { name: "label", type: "string", description: "What is measured. Names the drawing." },
        { name: "children", type: "ReactNode", description: "The drawing: an image, an SVG, a canvas, any content. It gives the stage its height. Without it, size the stage with `stageClassName`." },
        { name: "span", type: "number", default: "20", description: "How many units the drawing is wide. This is the scale: a plan 12 metres across has `span={12}`, on a phone and on a desktop." },
        { name: "unit", type: "string", default: '"cm"', description: "Written after every number." },
        { name: "second", type: "{ unit, per, divisions? }", description: "A second scale along the lower edge. `per` is the size of its unit in the first one: `{ unit: \"in\", per: 2.54 }`." },
        { name: "divisions", type: "number", default: "10", description: "Marks per unit, and the step a line snaps to." },
        { name: "length", type: "number", default: "56% of span", description: "Units on the ruler." },
        { name: "value / defaultValue", type: "RulerLine[]", default: "[]", description: "The lines, `{ id, from: { x, y }, to: { x, y } }`, in units from the top left corner. The length stands on the left of the way from `from` to `to`, or on the right where that is off the drawing. Controlled, or at first." },
        { name: "onChange", type: "(lines: RulerLine[]) => void", description: "A line was drawn or removed, all were cleared, or a change was undone. Leave `value` as it is to refuse." },
        { name: "pose / defaultPose", type: "{ x, y, angle }", description: "Where the 0 of the upper edge lies, in units, and the turn about it in degrees, clockwise. Controlled, or at first." },
        { name: "onPoseChange", type: "(pose) => void", description: "The ruler was put down, or a position typed. Not called while it is in the hand." },
        { name: "readOnly", type: "boolean", default: "false", description: "The ruler still moves, but no line is drawn or removed." },
        { name: "controls", type: "boolean", default: "true", description: "The fields and buttons under the drawing. Without them, lines cannot be drawn from the keyboard: offer your own way." },
        { name: "locale / digits", type: "string / number", default: '"en-US" / 1', description: "How numbers are written." },
        { name: "engraving / lineColor", type: "string", description: "Print in the middle of the ruler, and any CSS colour for lines and pencil. Default `--su-accent`, else `--chart-1`." },
        { name: "labels", type: "Partial<DraftingRulerLabels>", description: "Every word of it, for translation." },
        { name: "stageClassName / className", type: "string", description: "On the drawing's box, and on the whole." },
      ],
    },
  ],
  handles: [
    "Everything is laid out in units, so ruler and lines stay in place when the drawing gets another size",
    "Lines snap to the marks of the edge they are drawn on: tenths above, eighths of an inch below. They end at the rim of the drawing",
    "The hole turns the ruler about its 0. It catches at every 15 degrees and moves by tenths in between",
    "The middle of the ruler, with the hole, never leaves the drawing, so it can always be taken hold of and turned",
    "Escape, a cancelled touch or a lost window puts the ruler back, or drops the line being drawn",
    "The length on a line is a button that removes it. Undo, or Ctrl or Command and Z, takes back up to 50 changes, until the page changes the lines itself",
    "Where units are narrow, on a phone or on a map 1,200 metres wide, fine marks and some numbers are left out; the steps stay the same",
  ],
  states: [
    { state: "Lying", moves: "Nothing", timing: "-" },
    { state: "Pointer at an edge", moves: "A pencil stands there, with the reading", timing: "Follows the marks" },
    { state: "Drawing", moves: "The pencil leans, the line and its length grow", timing: "1:1" },
    { state: "In the hand", moves: "It lifts: a deeper shadow", timing: "200 ms" },
    { state: "Typed, or moved with the keys", moves: "It glides to its place", timing: "200 ms" },
    { state: "Reduced motion", moves: "It is there at once", timing: "-" },
  ],
  worksWith: [
    { slug: "measure-lens", title: "Measure Lens", note: "Reads the sizes of a page's own elements." },
    { slug: "ruler-slider", title: "Ruler Slider", note: "A number picked on a scale." },
    { slug: "number-field", title: "Number Field", note: "The fields under it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The ruler is a button that the arrow keys move, by one mark or, with Shift, by one unit. The hole is a slider for the angle: arrows for a degree, Page Up and Page Down for 15, Home for flat.",
        "Under the drawing, position and angle can be typed, and a line is drawn from one mark to another with the button beside them; its place on the ruler shows while you type.",
        "Each line is a button named by its length. What was drawn, removed or undone is announced politely, and the focus moves to Undo when a line takes its button with it.",
      ],
    },
    {
      title: "Only as exact as its scale",
      paragraphs: ["It measures on the picture. A photo taken at an angle, or a wrong `span`, gives wrong lengths."],
    },
  ],
  whenToUse: ["People need a distance off a flat picture whose scale you know."],
  whenNotToUse: ["Picking one number: use [Ruler Slider](/docs/ruler-slider).", "Drawings with their own editor: use its measuring tool.", "Pictures in perspective."],
};

export default meta;
