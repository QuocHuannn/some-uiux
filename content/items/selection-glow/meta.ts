import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "selection-glow",
  title: "Selection Glow",
  description:
    "Text that answers when it is selected. Wrap it around an article and the lines a reader selects catch fire, freeze over or catch the light, each one as it is reached. It follows the browser's own selection by mouse, touch or keyboard. The selected words stay readable, copying works as always, and with nothing selected it does nothing at all. One passage of your choice can be lit from the start.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["An essay, a poem or a story with a mood of its own", "A page opened from a shared quote, with that line already lit", "A small secret for people who read with the mouse"],
  examples: [
    { title: "Selection Glow", controls: [], registry: ["selection-glow"] },
    { title: "Three effects", controls: ["Select it"], registry: ["selection-glow"] },
    { title: "Any script, any direction", controls: [], registry: ["selection-glow"] },
  ],
  registry: ["selection-glow"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Your text. A box inside it with a solid background of its own hides the glow, because the glow is drawn behind the text." },
        { name: "effect", type: '"ember" | "frost" | "glint"', default: '"ember"', description: "ember: flames and sparks that burn down to a glow. frost: ice growing out from the edges. glint: a light that runs along each line." },
        { name: "color", type: "string", description: "The effect's colour: a theme token, a CSS variable or any CSS colour. ember is orange, frost pale blue and glint the theme's accent unless you say otherwise. It also tints the plain selection." },
        { name: "intensity", type: "number", default: "1", description: "Strength of the glow, 0 to 1. The tinted selection stays at any strength." },
        { name: "passage", type: "RefObject<HTMLElement>", description: "An element in your text to light while nothing is selected, such as the line a shared link points to. A selection takes the glow over; afterwards it returns, already settled." },
        { name: "disabled", type: "boolean", default: "false", description: "Leaves the browser's own selection alone." },
        { name: "className / style", type: "-", description: "On the root, a plain block around your text." },
      ],
    },
  ],
  handles: [
    "Follows every way of selecting text: dragging, double click, Shift with the arrow keys, Select all, the handles on a phone, or your own code.",
    "Lights each line as the selection reaches it and lets a line that only grows wider keep burning.",
    "Joins links and bold words into one line, follows right-to-left scripts, zoom, and text inside a scrolling box.",
    "Draws on a canvas just around the selected lines, never wider than the page, and only looks at text near the screen.",
    "Settles within five seconds, then holds still. The canvas and its GPU memory go away soon after the selection is cleared.",
  ],
  states: [
    { state: "Nothing selected", moves: "Nothing; there is no canvas unless you gave a passage", timing: "none" },
    { state: "ember", moves: "Flames flare up from each line, sparks rise, then a low glow", timing: "4.4s, then still" },
    { state: "frost", moves: "Ice needles creep out and a wave of light passes", timing: "1.8s, then still" },
    { state: "glint", moves: "A light runs along the lines in reading order and leaves a halo", timing: "1.7s, then still" },
    { state: "Selection cleared", moves: "The glow fades", timing: "200ms" },
    { state: "Reduced motion", moves: "The settled glow, at once and still", timing: "none" },
    { state: "No WebGL2", moves: "Only the tinted selection", timing: "none" },
  ],
  worksWith: [
    { slug: "selection-toolbar", title: "Selection Toolbar", note: "Actions for the selected text; the two work on the same selection." },
    { slug: "highlighter", title: "Highlighter", note: "A drawn mark on words you choose yourself." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The browser still draws the selection: a tint at 30% under text in the normal text colour, readable in light and dark. The glow is behind the text, hidden from screen readers, and never takes a click.",
        "Text in inputs and text areas keeps the browser's selection only, since a page cannot see where its lines are.",
      ],
    },
  ],
  whenToUse: ["One reading area whose subject suits it."],
  whenNotToUse: ["Editors, tables and tools, where people select all day long.", "Marking text for the reader: use [Highlighter](/docs/highlighter)."],
};

export default meta;
