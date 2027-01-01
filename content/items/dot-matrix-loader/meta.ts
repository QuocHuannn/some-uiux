import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dot-matrix-loader",
  title: "Dot Matrix Loader",
  description:
    "A square of 7 by 7 dots that loads with character. While the size of the work is unknown one of six patterns plays; once progress comes in the same dots light up in that pattern's own order, and the end is drawn in dots as a check or a cross. It never changes size, so a row or a tile around it stays still.",
  section: "Components",
  category: "Feedback",
  usedFor: ["A firmware push, an export or a sync where the size shows up only after a while", "A status mark on a device, a job or a pipeline card", "A loader that has to end in a clear, in-place result"],
  examples: [
    { title: "Dot Matrix Loader", controls: ["Devices", "Loading Loaded", "Beehive scale", "Reachable Offline"], registry: ["dot-matrix-loader", "button", "segmented-control"] },
    { title: "Patterns and states", controls: ["Pattern", "Orbit Radar Tide Fireflies Weave Bloom", "Progress", "Unknown 15% 55% 90%", "State", "Loading Success Error"], registry: ["dot-matrix-loader", "segmented-control"] },
  ],
  registry: ["dot-matrix-loader"],
  props: [
    {
      rows: [
        { name: "pattern", type: "\"orbit\" | \"radar\" | \"tide\" | \"fireflies\" | \"weave\" | \"bloom\"", default: "\"orbit\"", description: "What the dots do while waiting, and which order they light up in once progress is known. Switching mid-run carries on from the dots as they are." },
        { name: "state", type: "\"loading\" | \"success\" | \"error\"", default: "\"loading\"", description: "A result draws a check or a cross along its stroke while the other dots dim from the middle out; the cross ends with a small sideways shake. Going back to loading hands the dots back to the pattern." },
        { name: "progress", type: "number", description: "0 to 1, or undefined while nobody knows yet. The grid follows it on a spring, so a jump from a quarter to most of the way sweeps through the order. Lit dots rest a little below full and the newest one is brightest; the dark ones still show the pattern faintly." },
        { name: "size", type: "number", default: "56", description: "Width and height in px; the dots scale with it. Between 32 and 112 reads best." },
        { name: "label", type: "string", default: "\"Loading\"", description: "What the progress bar is called while it loads." },
        { name: "doneLabel / failedLabel", type: "string", default: "\"Done\" / \"Failed\"", description: "The name of the finished drawing, said once in a polite live region when the state turns to it." },
        { name: "decorative", type: "boolean", default: "false", description: "Hides the loader and its announcement, for a loader inside a control or a list that already reports the status." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. The dots draw in currentColor while loading, so a text colour class recolours them; success and error switch to the kit's green and red." },
      ],
    },
  ],
  handles: [
    "Unknown size, known progress and a result are one component: pass progress when it shows up and a state when the job ends, and every change carries on from the dots on screen",
    "Each pattern fills in an order that matches it: orbit grows square rings from the middle, radar sweeps clockwise, tide rises from the bottom under its moving surface, weave goes back and forth row by row",
    "The check and the cross are drawn dot after dot along their strokes, about 50 ms apart, with a small overshoot as each lands",
    "One frame loop writes radius and opacity to 49 circles and skips values that did not change; it stops once a result has settled and holds offscreen and in a hidden tab",
    "The box never changes size between states, so the text beside it does not shift",
  ],
  states: [
    { state: "Unknown size", moves: "The pattern plays", timing: "continuous" },
    { state: "Progress arrives", moves: "Pattern hands over to the fill order; the fill follows the value", timing: "spring" },
    { state: "Success", moves: "Others dim from the centre, the check is drawn dot by dot", timing: "about 50ms a dot" },
    { state: "Error", moves: "The cross is drawn, then a short sideways shake", timing: "about 0.5s" },
    { state: "Reduced motion", moves: "One still pose that breathes its opacity; fills and glyphs land at once", timing: "2.6s breath" },
  ],
  worksWith: [
    { slug: "spinner", title: "Spinner", note: "Inside a button or beside text, where a grid would be too dense." },
    { slug: "progress", title: "Progress", note: "A bar across a layout for page-level progress." },
    { slug: "led-matrix", title: "LED Matrix", note: "A bigger dot display for text, frames and meters." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "While loading the drawing is a progressbar named by label, with aria-valuenow from 0 to 100 once progress is known and no value while it is not. A result turns it into an image named by doneLabel or failedLabel, and a polite status line says that once. Nothing is said while it loads, so many loaders on one page make no noise; mark all but one decorative when several report the same job.",
        "The result is a shape, not only a colour: a check or a cross in dots.",
      ],
    },
  ],
  whenToUse: ["A compact loader for a tile, a device row or a card that should end in an in-place result.", "Work whose size becomes known partway through, such as an upload that first has to ask the device."],
  whenNotToUse: ["Inside a button or beside a line of text: use [Spinner](/docs/spinner).", "People need to see which step is running and for how long: use [Agent Loader](/docs/agent-loader)."],
};

export default meta;
