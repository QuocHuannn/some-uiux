import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "measure-lens",
  title: "Measure Lens",
  description:
    "Inspect mode for a live layout. Drag a box across it and every marked element the box touches is outlined with its real width and height, corner radius, padding and gap, read straight from the DOM. The numbers stay up after you let go so they can be read; a click clears them. From the keyboard, Enter measures everything and the arrow keys step through the elements one at a time, each read aloud.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Design system and component docs that show the spacing a component really uses",
    "Handoff pages where developers check sizes without opening a design file",
    "Teaching layout: padding, gap and radius on a real example",
  ],
  examples: [{ title: "Measure Lens", controls: [], registry: ["measure-lens"] }],
  registry: ["measure-lens"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "The layout. Mark each element to measure with data-measure=\"Name\". The layout does not take the pointer, so keep links and buttons out of it." },
        { name: "label", type: "string", default: '"Measure layout"', description: "Accessible name of the stage." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each keyboard measurement in a polite live region." },
        { name: "className", type: "string", description: "Classes for the root." },
      ],
    },
  ],
  handles: [
    "Sizes come from the element's box relative to the stage in layout px (the kit's localRect), so CSS zoom or a scaled preview still reports 1:1 numbers.",
    "Radius, padding and gap are read from computed style. Padding prints as P16, P8·12 (block·inline) or all four sides; gap appears only on flex and grid containers.",
    "Boxes are clipped to the selection, so a small drag over a large card shows only the slice it covers, while every label stays readable outside the clip.",
    "Labels flip inside a box near the bottom edge and are kept inside the stage horizontally.",
    "A resize of the stage re-measures the current selection, so numbers stay true when the container or fonts change.",
    "Press without dragging clears; a cancelled pointer clears too.",
  ],
  states: [
    { state: "Idle", moves: "Crosshair cursor over the layout", timing: "—" },
    { state: "Dragging", moves: "Solid selection box; touched elements outline with live numbers", timing: "per pointer move" },
    { state: "Released", moves: "Selection turns dashed; numbers stay until the next press", timing: "0ms" },
    { state: "Keyboard step", moves: "One element outlined with a 4px margin; its numbers are announced", timing: "0ms" },
    { state: "Reduced motion", moves: "Same: nothing animates", timing: "—" },
  ],
  worksWith: [
    { slug: "inspect", title: "Inspect", note: "An automatic, staged version for a hero; Measure Lens is the hands-on tool." },
    { slug: "dimension-frame", title: "Dimension Frame", note: "To size a box rather than read one." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stage is one Tab stop with role application, named by label and described by its key help. Enter or Space measures everything and announces how many elements were found; Right or Down and Left or Up step through the marked elements, Home and End jump, and each step reads \"Price, 58 by 30, radius 8, padding 4 8\". Escape clears.",
        "The overlay is aria-hidden; the layout itself stays readable to assistive technology.",
      ],
    },
    {
      title: "Touch",
      paragraphs: ["The stage takes touch for drawing (touch-action: none), so a page scroll has to start outside it. Keep it no taller than it needs to be on phones."],
    },
  ],
  whenToUse: ["Showing the real spacing and sizing of a component, on the page where it lives."],
  whenNotToUse: [
    "A hero animation that measures by itself: use [Inspect](/docs/inspect).",
    "Layouts with controls people should use: the stage takes the pointer.",
  ],
};

export default meta;
