import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pixel-editor",
  title: "Pixel Editor",
  description:
    "A small editor for pixel art: icons, avatars, badges, cross-stitch and tile patterns. Draw, erase, fill and pull straight lines on a grid of any size, mirror one half onto the other, step back and forward, and see the drawing at its real size as you go. All of it works from the keyboard.",
  section: "Components",
  category: "Forms",
  usedFor: ["Making an avatar or a team badge instead of uploading one", "Sprites and tiles in a level or game editor", "Stitch, bead and mosaic patterns with a count for each colour"],
  examples: [
    { title: "Pixel Editor", controls: [], registry: ["pixel-editor"] },
    { title: "A cross-stitch pattern", controls: [], registry: ["pixel-editor"] },
  ],
  registry: ["pixel-editor"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "(string | null)[] / same / (pixels) => void", description: "Colours row by row, null for empty. Called once for each stroke, fill, line, undo, redo and clear." },
        { name: "cols / rows", type: "number", default: "16 / same as cols", description: "Size of the grid. Up to about 48 cells stay easy to hit. Changing it crops or extends a drawing the editor holds; one you hold in value needs fitPixels." },
        { name: "palette", type: "{ name, value }[]", default: "nine colours", description: "Real colours such as #3e63dd, not variables: they go into the file." },
        { name: "defaultTool / defaultMirror", type: '"draw" | "erase" | "fill" | "line" / boolean', default: '"draw" / false', description: "What is on at first." },
        { name: "previews", type: "number[]", default: "[32, 64]", description: "Widths of the live previews in px; [] for none." },
        { name: "paper", type: "string", default: "the card, grey in dark", description: "Colour behind the empty cells. It is not part of the drawing. The default is lighter than the card in dark, so dark colours still show." },
        { name: "label", type: "string", default: '"Pixel drawing"', description: "Names the drawing for screen readers." },
        { name: "labels", type: "Partial<PixelEditorLabels>", default: "English", description: "Every word for another language: the tools and their tooltips, and what screen readers hear." },
        { name: "children", type: "ReactNode", description: "Under the previews: your own buttons, or figures worked out from the drawing." },
        { name: "className", type: "string", description: "Classes for the outer box." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "readPixels", type: "(rows, key) => Pixels", description: 'A drawing from rows of letters: readPixels(["..r.", ".rr."], { r: "#c8452f" }).' },
        { name: "pixelsToSvg", type: "(pixels, cols) => string", description: "The drawing as an SVG, sharp at any size. Works on the server." },
        { name: "pixelsToPng", type: "(pixels, cols, scale?) => string", description: "The drawing as a PNG data URL, 16 screen pixels to a cell by default." },
        { name: "fitPixels", type: "(pixels, cols, rows, from?) => Pixels", description: "Crops or extends a drawing you hold yourself." },
      ],
    },
  ],
  handles: [
    "Joins the cells of a fast stroke, so a line drawn in one flick has no gaps.",
    "Counts a whole stroke as one step back, and keeps a hundred of them. With the keys each cell is a step.",
    "Pours a fill outward from where it was pressed.",
    "Shows where the next cell goes, and its mirrored twin, before you press.",
  ],
  states: [
    { state: "Draw or erase", moves: "Cells follow the pointer", timing: "instant" },
    { state: "Fill", moves: "Colour spreads from the pressed cell", timing: "260ms" },
    { state: "Line", moves: "The line is shown from the first cell to the pointer until you let go", timing: "instant" },
    { state: "Reduced motion", moves: "A fill is there at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "avatar-upload", title: "Avatar Upload", note: "When people have a picture already." },
    { slug: "snap-sketch", title: "Snap Sketch", note: "Freehand strokes that tidy themselves." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The grid is one tab stop. Arrow keys move a cell cursor and read out its row, column and colour; Space uses the tool, and Shift with an arrow paints on the way. With the line tool, Space sets the start and Space again ends it. D, E, F and L choose a tool, M mirrors, 1 to 9 choose a colour, and Control or Command Z steps back. The tools and colours are radio groups of their own.",
      ],
    },
  ],
  whenToUse: ["The drawing is made of cells, and each one counts."],
  whenNotToUse: ["Notes and shapes on a board: use [AI Whiteboard](/docs/ai-whiteboard).", "A signature: use [Signature Pad](/docs/signature-pad)."],
};

export default meta;
