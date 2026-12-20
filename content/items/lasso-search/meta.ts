import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lasso-search",
  title: "Lasso Search",
  description:
    "A way to point at part of a surface instead of describing it. Switch lasso mode on and the surface dims behind a breathing glow; draw a loop around one thing or several and a ring settles on what you caught while a result sheet rises from the bottom. A tap catches the thing under the finger, and the arrow keys walk the same targets for anyone not using a pointer.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "\"What is this?\" lookups on a photo, a diagram or a product shelf",
    "Asking an assistant about one region of a chart, a screenshot or a floor plan",
    "Picking a handful of items on a visual board to compare or act on together",
    "Touch-first kiosks and catalogues where typing a name is slower than circling it",
  ],
  examples: [{ title: "Lasso Search", controls: ["Catch", "One Several"], registry: ["lasso-search"] }],
  registry: ["lasso-search"],
  props: [
    {
      title: "LassoSearch",
      rows: [
        { name: "children", type: "ReactNode", description: "The surface. It turns inert while lasso mode is on, so its own controls cannot be pressed through the drawing layer." },
        { name: "renderResult", type: "(values, done) => ReactNode", description: "The sheet for a catch. Call `done` to close it; lasso mode stays on and focus returns to the drawing layer. Without it there is no sheet: `onSelect` runs and the loop fades, ready for the next one." },
        { name: "onSelect", type: "(values: string[]) => void", description: "Every catch, values in reading order." },
        { name: "multiple", type: "boolean", default: "false", description: "Catch every target whose middle is inside the loop. Off, only the one nearest the loop's middle is caught." },
        { name: "active / defaultActive / onActiveChange", type: "boolean", default: "false", description: "Lasso mode. Turning it off from outside drops the loop and the sheet and moves focus to the built-in button." },
        { name: "hint", type: "string", default: "\"Draw a loop around something\"", description: "The pill at the top while lasso mode waits." },
        { name: "emptyText", type: "string", description: "Shown in the pill and spoken when a loop catches nothing." },
        { name: "triggerLabel", type: "string", default: "\"Lasso search\"", description: "The built-in button; it reads \"Exit lasso\" while the mode is on." },
        { name: "label", type: "string", default: "\"Lasso area\"", description: "Names the drawing layer; the key help is appended." },
        { name: "showTrigger", type: "boolean", default: "true", description: "Hide the built-in button when your own toolbar drives `active`." },
        { name: "announce", type: "boolean", default: "true", description: "Speak highlights and catches through a polite live region. Turn off when several surfaces share a page." },
        { name: "className", type: "string", description: "On the surface frame." },
      ],
    },
    {
      title: "LassoTarget",
      rows: [
        { name: "value", type: "string", description: "Unique within the surface. Required." },
        { name: "label", type: "string", description: "Spoken when the arrow keys land on it and in the catch. Required." },
        { name: "children / className", type: "ReactNode / string", description: "Anything; it is measured where it is drawn, so grids, absolute layouts and scaled content all work." },
      ],
    },
  ],
  handles: [
    "Loops drawn fast on touch screens stay round: batched pointer moves are read one by one",
    "A tap (a path under 24px) catches the target under it, so the mode never needs a precise loop",
    "A loop that encloses no middle falls back to the target under the loop's centre; one that misses everything says so and fades",
    "A second finger, a lost pointer capture or a cancelled touch drops the loop instead of leaving it half drawn",
    "Rings follow their targets through resizes and late layout",
    "Right-to-left pages: reading order and the arrow keys mirror",
    "Forced colours: the edge glow becomes a system highlight outline and the rings take the highlight colour",
  ],
  states: [
    { state: "Lasso mode on", moves: "The surface dims and an edge glow breathes; the hint pill shows", timing: "180ms in, 2.4s breath (paused off screen and in a hidden tab)" },
    { state: "Drawing", moves: "A gradient stroke with a soft glow follows the pointer", timing: "per pointer event" },
    { state: "Caught", moves: "The loop closes with a faint fill, rings settle on the caught targets, the sheet springs up", timing: "280ms rings, glide spring sheet" },
    { state: "Nothing caught", moves: "The stroke fades and the pill explains", timing: "280ms" },
    { state: "Sheet closed", moves: "Done, Escape or a press on the dimmed surface: the sheet sinks and fades, the loop clears", timing: "180ms" },
    { state: "Reduced motion", moves: "No breathing, no spring or fades: every state is drawn at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "context-menu", title: "Context menu", note: "When the action list is known and only the target varies." },
    { slug: "sheet", title: "Sheet", note: "For a result too large for the built-in sheet." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The button turns the mode on and moves focus to the drawing layer, one Tab stop. Arrows walk the targets in reading order with a dashed ring, Home and End jump to the ends, Enter (or Space with one catch) searches the ringed target. With `multiple`, Space adds or removes the ringed target and Enter searches the set.",
        "Escape, from the layer, the sheet or the Exit button, closes the sheet first, then leaves the mode with focus on the button. When the sheet opens it takes focus; when it closes focus returns to the drawing layer.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing layer is an application region whose name carries the key help. Highlights (\"Folding rule, 4 of 6\"), additions and catches are spoken through a polite live region only in answer to the user; nothing speaks on load. The surface under the layer is inert while the mode is on.",
        "Give every target a short `label`: it is the only name a screen reader hears for a picture.",
      ],
    },
  ],
  whenToUse: ["The thing to ask about is easier to point at than to name: pictures, diagrams, dense visual boards.", "A playful, touch-first lookup where drawing the loop is part of the delight."],
  whenNotToUse: ["The targets are plain list rows or buttons: let them be pressed directly.", "Precise rectangular selection of cells or text: use the surface's own selection model."],
};

export default meta;
