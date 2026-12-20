import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "jiggle-grid",
  title: "Jiggle Grid",
  description:
    "A grid of app-style tiles with an edit mode. Hold a tile, or press Edit, and every tile starts to wobble and grows a small remove badge; drag one and the rest glide aside to make room, and the same hold can go straight into the drag. Done, Escape or a press on the empty space around the tiles ends it. Keyboard users move between tiles with the arrows, pick one up with Space, carry it with the arrows and put it down again, and hear each new position.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Launchers and home screens of tools, apps or shortcuts",
    "Pinned items in a sidebar or a workspace start page",
    "Favourites and quick actions people arrange for themselves",
    "Mock-ups of phone and tablet home screens",
  ],
  examples: [
    { title: "Jiggle Grid", controls: ["Tiles", "Put everything back"], registry: ["jiggle-grid"] },
    { title: "Pinned tools with fixed tiles", controls: [], registry: ["jiggle-grid"] },
  ],
  registry: ["jiggle-grid"],
  props: [
    {
      title: "JiggleGrid",
      rows: [
        { name: "items / defaultItems", type: "JiggleItem[]", description: "{ id, label, icon, tone? }, controlled or not. icon is drawn at 28px in the tile's ink; tone holds the tile's fill and ink classes (\"bg-chart-1 text-white\")." },
        { name: "onItemsChange", type: "(items) => void", description: "The new order after every move, and the list without the tile after a removal." },
        { name: "onOpen", type: "(item) => void", description: "A tile pressed outside edit mode. The press that ends a long hold does not open anything." },
        { name: "editing / defaultEditing / onEditingChange", type: "boolean / boolean / (editing) => void", description: "Edit mode, controlled or not." },
        { name: "removable", type: "(item) => boolean", default: "every tile", description: "Tiles that get a remove badge (and respond to Delete) in edit mode." },
        { name: "columns", type: "number", default: "4", description: "Tiles per row. Each column shares the width equally." },
        { name: "holdMs", type: "number", default: "450", description: "How long a press must last to start edit mode. Moving more than 8px first cancels it, so the page still scrolls." },
        { name: "angle", type: "number", default: "2", description: "Wobble in degrees; each tile adds up to 60% more and keeps its own pace." },
        { name: "label", type: "string", default: '"Apps"', description: "Accessible name of the list of tiles." },
        { name: "hint / editingHint", type: "string", default: '"Hold a tile to rearrange" / "Drag to move"', description: "The line beside the button in each mode." },
        { name: "editLabel / doneLabel", type: "string", default: '"Edit" / "Done"', description: "The button's words in each mode." },
        { name: "announce", type: "boolean", default: "true", description: "Reads moves and removals out politely." },
        { name: "className / style", type: "string / CSSProperties", description: "On the card around the tiles." },
      ],
    },
  ],
  handles: [
    "A long hold can turn into a drag without lifting the finger, and the page does not scroll under a finger that is carrying a tile",
    "The tile under the finger is found by the nearest cell, so dragging past the last row or between tiles still lands somewhere sensible",
    "Removing the focused tile moves focus to the tile now in its place (or the one before it), or to the Done button when none are left",
    "The wobble pauses off screen and in a background tab, and every tile wobbles at a slightly different pace so the grid looks alive, not mechanical",
  ],
  states: [
    { state: "Edit", moves: "Tiles rock a couple of degrees either side, each at its own pace, and remove badges pop in", timing: "260–360ms per swing; badge 280ms" },
    { state: "Lift", moves: "The held tile grows to 1.12× with a deeper shadow and stops rocking", timing: "180ms" },
    { state: "Make room", moves: "The other tiles glide to their new cells", timing: "410ms glide" },
    { state: "Drop", moves: "The tile settles into its cell", timing: "410ms glide" },
    { state: "Remove", moves: "The tile shrinks away, then the rest close the gap", timing: "180ms, then 410ms" },
    { state: "Reduced motion", moves: "No wobble or glides; badges, the lifted ring and the Done button still show edit mode", timing: "instant" },
  ],
  worksWith: [
    { slug: "sortable", title: "Sortable", note: "Reordering a list of rows rather than a grid of tiles." },
    { slug: "tool-dock", title: "Tool Dock", note: "A row of tools that magnify on hover." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The tiles are one Tab stop; the arrow keys move between them (Home and End to the ends) and Enter opens the focused one. The Edit button switches modes. In edit mode Space or Enter picks the focused tile up, the arrows carry it, Space or Enter drops it and Escape puts it back where it was; Delete or Backspace removes it. Escape outside a move leaves edit mode.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Every tile is a button named by its label, with instructions for the current mode attached as its description. A polite region reads each pick-up, move, drop and removal with the position (\"Notes, position 4 of 15\"). Remove badges are named (\"Remove Notes\") and reachable by screen reader swipe; keyboard users use Delete instead, so the grid stays a single Tab stop.",
      ],
    },
  ],
  whenToUse: [
    "A set of tiles that belongs to the person using it, where arranging them is part of making the space their own.",
  ],
  whenNotToUse: [
    "Ordered data such as a ranking or a queue: [Sortable](/docs/sortable) rows show order more plainly.",
    "Grids that change often on their own: a tile moving under someone's finger is confusing.",
  ],
};

export default meta;
