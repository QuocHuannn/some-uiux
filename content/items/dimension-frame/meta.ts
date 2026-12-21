import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dimension-frame",
  title: "Dimension Frame",
  description:
    "The selection frame of a design tool, on its own. Eight handles resize a frame on a canvas and two pills beside its edges show the width and height; click a pill to type an exact size. Handles work from the keyboard too, the frame never leaves the canvas or shrinks below a minimum, and Escape during a drag puts it back where it started.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Placing and sizing a region on a template: a badge, a label, a print area",
    "Choosing a crop or capture area on a canvas",
    "Layout editors and page builders that need one resizable box",
  ],
  examples: [{ title: "Dimension Frame", controls: [], registry: ["dimension-frame"] }],
  registry: ["dimension-frame"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "{ x, y, width, height }", default: "120, 70, 200 × 150", description: "The frame in canvas units, controlled or not. It is rounded and fitted inside the canvas." },
        { name: "onValueChange", type: "(box) => void", description: "Every change, each pointer move included." },
        { name: "onValueCommit", type: "(box) => void", description: "Once a change settles: a drag ends, a key step lands, a typed size is accepted." },
        { name: "canvas", type: "{ width, height }", default: "440 × 300", description: "Size of the canvas in the same units. The stage keeps this aspect and scales to its container." },
        { name: "min", type: "number", default: "40", description: "Smallest width and height." },
        { name: "children", type: "ReactNode", description: "Fills the frame and is clipped to it, so content reflows as the frame changes, as on a canvas." },
        { name: "label", type: "string", default: '"Canvas"', description: "Name of the canvas group." },
        { name: "announce", type: "boolean", default: "true", description: "Reads the settled size (\"216 by 150\") in a polite live region." },
        { name: "className", type: "string", description: "Classes for the root. It reserves room on the right and below for the pills." },
        { name: "resizeBox(box, u, v, dx, dy, canvas, min)", type: "FrameBox", description: "The same resize as a pure function, for your own handles or tests." },
      ],
    },
  ],
  handles: [
    "Pointer travel is converted to canvas units from the stage's on-screen size, so the frame tracks the finger exactly at any zoom or container width.",
    "Each handle owns only its edges: a side handle ignores the other axis, a corner moves two edges, and a left or top edge stops at min before it can cross the opposite one.",
    "A typed size grows from the right or bottom edge first, then from the left or top if the canvas runs out, so 999 fills the canvas instead of being refused.",
    "Escape during a drag, a cancelled pointer or lost capture restore the frame from before the drag; onValueCommit is not called.",
    "Handles have 28px hit areas around a 10px mark; the pills sit clear of them.",
    "The canvas is physical, as in design tools: on a right-to-left page x still counts from the left and the arrow keys move edges the way they point.",
  ],
  states: [
    { state: "Idle", moves: "Dashed frame, small handle marks", timing: "—" },
    { state: "Hover a handle", moves: "The mark grows to 125%", timing: "120ms" },
    { state: "Dragging", moves: "Frame turns solid, the held mark fills; the pills count live", timing: "per pointer move" },
    { state: "Editing a size", moves: "The pill becomes a text field; Enter accepts, Escape keeps the old size", timing: "0ms" },
    { state: "Reduced motion", moves: "Marks change size without a transition", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ratio-frame", title: "Ratio Frame", note: "When the shape is picked from presets rather than drawn." },
    { slug: "image-cropper", title: "Image Cropper", note: "To crop a picture with zoom and rotation." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas is a labelled group. Each handle is a button named for its edge (\"Resize from bottom right\") and described by the key help; arrow keys move the edges it owns by 1, Shift by 10.",
        "The pills are buttons (\"Edit frame width: 216\"); the field that replaces one is named Frame width or Frame height. Enter or Escape hands focus back to the pill.",
        "Settled sizes are announced politely, not every pointer move.",
      ],
    },
  ],
  whenToUse: ["One box on a known canvas whose exact size matters."],
  whenNotToUse: [
    "Many objects with selection, snapping and layers: that is a full canvas editor.",
    "Resizing page panels: use [Resizable](/docs/resizable).",
  ],
};

export default meta;
