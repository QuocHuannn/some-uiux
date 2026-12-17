import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "morph-loader",
  title: "Morph Loader",
  description:
    "A small loader drawn with four strokes that bend from one figure into another: an arc that stretches as it turns, dots chasing round a circle, equaliser bars or a ratcheting plus. When the work ends the same strokes become a tick or an X, one after another, and reopen into the loader when the next request starts.",
  section: "Components",
  category: "Feedback",
  usedFor: ["A Save or Send button that shows its own result", "Phases of one request (connecting, then uploading)", "A row or a field that finishes in place"],
  examples: [
    { title: "Morph Loader", controls: [], registry: ["morph-loader", "button", "checkbox"] },
    { title: "Every shape", controls: [], registry: ["morph-loader", "segmented-control"] },
  ],
  registry: ["morph-loader"],
  props: [
    {
      rows: [
        { name: "shape", type: '"arc" | "orbit" | "bars" | "plus"', default: '"arc"', description: "The figure while loading. A new shape mid-load bends the strokes into it, so one loader can say which phase a request is in." },
        { name: "status", type: '"loading" | "done" | "error"', default: '"loading"', description: "done bends the strokes into a tick, error into an X; loading opens them back into the shape." },
        { name: "size", type: "number", default: "20", description: "Width and height in px. The drawing sits on a 24-unit grid, so it stays crisp from 14px to a 64px empty state." },
        { name: "weight", type: "number", default: "2", description: "Stroke width in grid units. Try 2.4 at 16px so it matches 1.5px icons." },
        { name: "colored", type: "boolean", default: "true", description: "The check takes the success colour and the cross the danger colour. false keeps the text colour, for a loader on a filled button." },
        { name: "labels", type: "{ loading?, done?, error? }", default: '"Working", "Complete", "Could not finish"', description: "What a screen reader hears in each state." },
        { name: "announce", type: "boolean", default: "true", description: "false: no status role and no hidden text, for a loader inside a control that already reports progress." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root span. The strokes use the text colour." },
      ],
    },
  ],
  handles: [
    "Drives every stroke's ends, control point, width and opacity with separate springs; one figure can therefore turn into any other, and an interruption carries its speed",
    "Turns into the tick or the X stroke by stroke, then pops the mark once",
    "Keeps a fixed square footprint, so a state change never moves the layout around it",
    "Runs its frame loop only while something moves, and sleeps off screen and in a hidden tab",
    "Draws a still figure per state under reduced motion and swaps it at once",
  ],
  states: [
    { state: "Loading", moves: "The shape loops: the arc turns and stretches, dots chase, bars rise in turn, the plus turns a quarter at a time", timing: "1.05 to 2.4s loops" },
    { state: "New shape", moves: "The strokes bend into the new figure", timing: "spring, about 250ms" },
    { state: "Done / error", moves: "The strokes become a tick or an X in turn, then the mark pops", timing: "55ms apart, spring" },
    { state: "Reduced motion", moves: "A still figure per state", timing: "instant" },
  ],
  worksWith: [
    { slug: "spinner", title: "Spinner", note: "A plain ring when nothing needs to show a result." },
    { slug: "agent-loader", title: "Agent Loader", note: "A glyph per agent phase (thinking, searching, writing) with a label and a timer." },
    { slug: "button", title: "Button", note: "Put it in the icon slot with announce off, and say the result in a live region." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The root is a status region with hidden text that follows the state, so a screen reader hears the change once; the drawing itself is hidden. The result never rests on colour alone: the mark is a tick or an X.",
        "Inside a button that already changes its label, set announce to false so the change is heard once, and keep the button focusable while it works (aria-disabled, not disabled).",
      ],
    },
  ],
  whenToUse: ["A short request whose result should show in the same spot: save, send, sync, publish.", "One request with phases you want to tell apart without words."],
  whenNotToUse: ["The amount of work is known: use [Progress](/docs/progress).", "Placeholders for content on its way: use [Skeleton](/docs/skeleton)."],
};

export default meta;
