import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hand-drawn-sketch",
  title: "Hand-drawn Sketch",
  description: "Whiteboard drawings that sketch themselves stroke by stroke: an agent flow, a dashboard wireframe or a chat with a cited answer, in wobbly double strokes with hatched fills in your accent. SketchFrame puts the same hand-drawn box, with a hatched shadow, round any content.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["How-it-works section", "Feature or bento card", "Early-stage or beta product page", "Onboarding and empty states"],
  examples: [
    {
      title: "Hand-drawn Sketch",
      controls: ["Scene", "Agent flow Dashboard Chat", "Roughness", "Neat Sketchy Wild", "Hatch Loop Pause Redraw"],
      registry: ["hand-drawn-sketch"],
    },
    {
      title: "Sketch frames",
      controls: [],
      registry: ["hand-drawn-sketch"],
    },
  ],
  registry: ["hand-drawn-sketch"],
  props: [
    {
      title: "HandDrawnSketch",
      rows: [
        { name: "scene", type: "\"agent-flow\" | \"dashboard\" | \"chat\"", default: "\"agent-flow\"", description: "agent-flow: a prompt goes to an agent, which picks a tool for each step and returns a report. dashboard: a wireframe with three metrics and a rising chart. chat: a question about a failed run and an answer citing its trace." },
        { name: "roughness", type: "number", default: "1", description: "Wobble, 0 (neat) to 2 (wild)." },
        { name: "hatch", type: "boolean", default: "true", description: "Hachure fills in the accent: the agent, a tool, the chart area, the retry button." },
        { name: "draw", type: "boolean", default: "true", description: "Sketch stroke by stroke the first time it is on screen. false shows the finished drawing." },
        { name: "loop", type: "boolean | number", default: "false", description: "Hold the finished drawing 3 s (or n seconds), fade it out and draw it again." },
        { name: "speed", type: "number", default: "1", description: "Drawing speed, 0.25 to 4. A scene takes about 6 s at 1×." },
        { name: "labels", type: "Partial<SketchFlowLabels>", description: "agent-flow text: prompt (two lines), agent, tools (three), result (two lines). Lines do not wrap: about 16 characters fit a prompt or result line and 14 a tool name at full size (fewer on phones); longer text ends in an ellipsis. The default label reads your labels out." },
        { name: "accent", type: "string", default: "\"chart-1\"", description: "Hachure and highlighted strokes: a theme token, a CSS variable or any CSS colour." },
        { name: "seed", type: "number", default: "2", description: "The wobble. The same seed draws the same lines on the server and the client." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the drawing. It also holds offscreen, in hidden tabs and with prefers-reduced-motion (finished drawing)." },
        { name: "label", type: "string", description: "Accessible description. The default describes the scene." },
        { name: "className", type: "-", description: "On the root, 400 × 260 in proportion, up to 640px wide; it scales with its container." },
      ],
    },
    {
      title: "SketchFrame",
      rows: [
        { name: "children", type: "ReactNode", description: "The content. It is untouched; the frame is drawn in an aria-hidden SVG measured to the box." },
        { name: "shadow", type: "boolean", default: "true", description: "A hatched shadow along the right and bottom edges, 6px out." },
        { name: "roughness", type: "number", default: "1", description: "Wobble, 0 to 2." },
        { name: "color / accent", type: "string", default: "\"foreground\" / \"chart-1\"", description: "Frame strokes and shadow hatch: theme tokens, CSS variables or CSS colours." },
        { name: "draw", type: "boolean", default: "true", description: "Draw the frame when it first comes into view." },
        { name: "seed", type: "number", default: "1", description: "The wobble; give each card its own so they do not look stamped." },
        { name: "className / style", type: "-", description: "The box: padding, layout. Default \"p-5\"." },
      ],
    },
    {
      title: "Geometry",
      rows: [
        { name: "sketchLine / sketchRect / sketchEllipse", type: "(…, rng, rough) => string", description: "Wobbly path data for your own drawings, from a seeded `sketchRng(seed)`." },
        { name: "sketchHachure / sketchArrow", type: "(…) => string | { line, head }", description: "45° hatch lines over a box (clip them to any shape) and a bent arrow with a two-stroke head." },
      ],
    },
  ],
  handles: [
    "Draws every line as a seeded, slightly wobbly curve that overshoots its corners, with a fainter second pass on boxes, like a pen going over it again.",
    "Fills key shapes with hachure clipped to the shape, in the accent colour.",
    "Sketches one stroke after another on a timeline, and fades each label in after its shape.",
    "Waits offscreen and starts drawing when it comes into view; can loop with a hold, a fade and a redraw.",
    "Frames any content with SketchFrame: measured to the box, redrawn when the box changes size, with an optional hatched shadow.",
    "Keeps its text at least 12px on screen: on narrow cards the labels grow inside the drawing and anything that no longer fits its box ends in an ellipsis.",
    "Is one image to assistive tech, with a label that says what the sketch shows.",
  ],
  states: [
    { state: "Drawing", moves: "Strokes draw on in order; labels fade in after their shapes", timing: "about 6s per scene at 1×" },
    { state: "Finished", moves: "The drawing holds", timing: "none" },
    { state: "Loop", moves: "Holds, fades out and draws again", timing: "3s hold, 0.4s fade" },
    { state: "Offscreen / hidden tab / paused", moves: "The drawing holds where it is", timing: "none" },
    { state: "Reduced motion", moves: "The finished drawing, at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "highlighter", title: "Highlighter", note: "Highlighter marks a phrase in running text; Hand-drawn Sketch draws pictures and frames blocks in the same hand." },
    { slug: "grain-texture", title: "Grain Texture", note: "A light grain under the sketch gives it a paper feel." },
    { slug: "empty-states", title: "Empty States", note: "For an early-stage product, a sketch can stand in for a polished empty-state scene." },
    { slug: "catalog-grid", title: "Catalog Grid", note: "Not to be confused with the catalog grid's Sketch kit: those are neat hairline schematic thumbnails of components; this draws wobbly, hand-made scenes and frames." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The sketch is role=\"img\" with a label describing the scene; its SVG text is hidden from assistive tech so it is not read twice. Nothing in it takes focus.",
        "Strokes draw with a dash offset on small SVG paths; labels fade with opacity. It pauses offscreen, in hidden tabs and with `paused`, and with prefers-reduced-motion it is the finished drawing.",
        "SketchFrame draws over the box edge only; the content keeps its own semantics and focus order.",
      ],
    },
  ],
  whenToUse: [
    "A friendly, early-stage or explanatory tone: how it works, a beta page, a docs overview.",
    "A feature card where a sketch reads faster than a screenshot of a UI that will change.",
  ],
  whenNotToUse: [
    "Marking up words in a paragraph: use [Highlighter](/docs/highlighter).",
    "A polished product picture: use a real screenshot or a finished illustration.",
  ],
};

export default meta;
