import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-canvas-editor",
  title: "Canvas Editor",
  description:
    "A small design tool for one fixed-size page: the artboard always fits its stage, layers are picked on it or in a rail, dragged and resized with eight handles that snap to edges, centres and other layers, and edited in an inspector. Arrow keys nudge, every edit can be undone and redone, and on a phone the rail and the inspector become tabs under the artboard.",
  section: "Templates",
  category: "CMS apps",
  usedFor: ["Flyer, post and slide makers", "Template customisers in a product (badges, certificates, covers)", "Ad and banner variants on a fixed size", "Label and sticker layouts", "Any editor where objects hold a position instead of reflowing"],
  examples: [{ title: "Canvas Editor", controls: [], registry: ["template-canvas-editor"] }],
  registry: ["template-canvas-editor"],
  props: [
    {
      rows: [
        { name: "artboard", type: "{ name, w, h }", default: "a 1080 × 1350 flyer", description: "The page size in px and its name. The artboard is scaled to fit; its coordinates stay in these px." },
        { name: "layers", type: "Layer[]", default: "a made-up lantern walk flyer", description: "Back to front. Each has id, name, kind (text or shape), x, y, w, h, fill, radius, opacity, hidden and locked; text layers add text, size, weight, colour and align." },
        { name: "defaultSelectedId", type: "string | null", default: "\"title\"", description: "The layer selected first, or none." },
        { name: "onDocumentChange", type: "(layers) => void", description: "The layers after every committed change: a drag ends, a field changes, undo or redo. Save them wherever you keep documents." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: fills the window. fill: fills its parent." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For an editor inside another page: no main landmark of its own, and unique landmark names." },
        { name: "Data", type: "canvas-editor-data.ts", description: "ARTBOARD, LAYERS, the theme paints, and the pure helpers: snapping, restack, duplicate and the undo history." },
      ],
    },
  ],
  handles: [
    "Scales the artboard to fit the space between the panels and keeps it there as the window changes; there is no free zoom or pan, so the whole page is always in view.",
    "Selects a layer from the artboard (pointer) or the rail, and draws a box with eight handles at screen size, whatever the scale.",
    "Moves a layer by dragging it and resizes it from any handle, snapping its edges and centre to the artboard and to the other visible layers, with a guide line and a live position or size readout. Alt places it freely; Escape during a drag puts it back.",
    "Nudges the focused layer 1px with the arrow keys (10px with Shift), resizes it with Alt and the arrows, duplicates it with Ctrl or Cmd and D, restacks it with [ and ], and removes it with Delete.",
    "Lists layers front to back in a rail with show and lock switches; Up and Down move the selection, Alt with Up or Down reorders.",
    "Edits position, size, text, size and weight of type, alignment, text colour, fill, corner radius and opacity of the selected layer; locked layers keep their fields read-only.",
    "Keeps an undo history of every change, merging a run of edits to one field (a scrub, a typed word, a string of nudges) into one step; Ctrl or Cmd with Z undoes, with Shift (or Ctrl and Y) redoes.",
    "Folds the rail and the inspector into Layers and Properties tabs under the artboard below 600px of width, with touch-size handles.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the artboard paints at its fitted size", timing: "none" },
    { state: "Dragging a layer or a handle", moves: "The layer follows the pointer with no easing; guides appear where it snaps", timing: "none" },
    { state: "Keyboard, inspector, undo and redo", moves: "Changes land at once", timing: "none" },
    { state: "Reduced motion", moves: "Same as above: the editor has no animation of its own", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scrub-input", title: "Scrub Input", note: "Every number in the inspector: drag the label to scrub, or type." },
    { slug: "segmented-control", title: "Segmented Control", note: "Text alignment, and the phone tabs." },
    { slug: "resizable", title: "Resizable Panels", note: "Put the rail and the inspector in resizable panels if your users want wider ones." },
    { slug: "inspector-panel", title: "Inspector Panel", note: "A richer property panel for more layer types." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The artboard picture is one image with the page's name; the layers are reached through the rail (a list with one tab stop) and the selection box, a focusable control named after the layer with its kind, position and size, which the arrow keys move. The handles are for the pointer; Alt and the arrows resize from the keyboard.",
        "The eye and lock buttons in the rail are pointer shortcuts; the inspector's Visible and Lock buttons do the same from the keyboard. Undo, Redo, Forward and Backward stay focusable when there is nothing to do and say so in the status line. Every action is announced in a polite status line.",
        "Focus never drops: deleting a layer selects its neighbour and keeps focus where the delete came from (the box, the rail or the inspector); deleting the last layer, or Escape, moves focus to the artboard, where Enter selects the front layer again.",
        "The artboard is laid out left to right in every page direction, because its coordinates are physical; the panels around it follow the page.",
      ],
    },
  ],
  whenToUse: ["People arranging a few objects on a page of a fixed size, where each object keeps the position it is given.", "A customiser inside a product: let people adjust a template you ship rather than draw from nothing."],
  whenNotToUse: ["An infinite whiteboard with zoom, pan and connectors: this editor works on one page of a fixed size.", "Content that reflows, such as documents and emails: use a rich text editor."],
};

export default meta;
