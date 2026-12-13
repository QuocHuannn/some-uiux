import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "diagram-viewer",
  title: "Diagram Viewer",
  description: "Pan and zoom any SVG or element, inline or full screen. A toolbar with zoom, fit, 100%, full screen and Copy SVG, wheel, pinch and keyboard, a readable floor for inline diagrams, and a renderer prop so Mermaid or any engine can draw into it without being bundled.",
  section: "Blocks",
  category: "Content",
  usedFor: ["Mermaid in docs", "Architecture diagrams", "Flow charts", "Large charts", "Screenshots"],
  examples: [
    { title: "Diagram Viewer", controls: ["Diagram", "Wide flow, Small", "Full screen", "Copy SVG"], registry: ["diagram-viewer"] },
    { title: "With a renderer", controls: [], registry: ["diagram-viewer"] },
    { title: "Any element, filling a panel", controls: [], registry: ["diagram-viewer"] },
  ],
  registry: ["diagram-viewer"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Any SVG or element. An SVG's size comes from its viewBox; an element is measured." },
        { name: "svg", type: "string", description: "SVG markup, put in as nodes. Scripts, on* handlers and javascript: links are removed; sanitize untrusted markup first." },
        { name: "source / renderer", type: "string / (source, signal) => Promise<string | SVGElement>", description: "Draws source into SVG on the client. The older call's signal aborts when the source changes; a throw shows the error with the source and Try again." },
        { name: "label", type: "string", default: "\"Diagram\"", description: "The accessible name and the full-screen title." },
        { name: "mode", type: "\"inline\" | \"fill\"", default: "\"inline\"", description: "Inline: column wide, as tall as needed up to maxHeight. Fill: fills the parent, fitted with padding, a plain wheel pans." },
        { name: "maxHeight", type: "number", default: "480", description: "The tallest an inline view grows before it pans." },
        { name: "minZoom", type: "number", default: "0.7", description: "Inline, a diagram is never fitted below this scale; the rest pans." },
        { name: "fullScreen", type: "boolean", default: "true", description: "The full screen button and the hint's link." },
        { name: "copy", type: "boolean | (svg) => void", default: "true", description: "Copy SVG. A function gets the markup instead of the clipboard." },
        { name: "defaultView / onViewChange", type: "{ view: { x, y, k }, fitted }", description: "Start from a remembered view; hear every zoom and pan to remember it." },
        { name: "toolbarStart / toolbar", type: "ReactNode / boolean", default: "- / true", description: "Something at the start of the toolbar row (Diagram | Code tabs), or no toolbar at all." },
      ],
    },
  ],
  handles: [
    "Shows a diagram as wide as its column and as tall as it needs; one that does not fit is scaled down, never below 70%, and the rest pans.",
    "Zooms with the toolbar, Cmd or Ctrl + wheel, a trackpad pinch or two fingers, around the pointer; drags to pan; + - 0 1 and the arrows from the keyboard.",
    "Keeps the page scrolling under a plain wheel inline; a sideways wheel or Shift + wheel pans a wide diagram in place.",
    "Opens full screen fitted to the window, and gives focus back to the button on close.",
    "Copies the SVG, and draws from any renderer you pass (Mermaid, Graphviz, your server) with an AbortSignal, a drawing state and the error with its source.",
    "Takes any SVG markup or element; scripts, event handlers and javascript: links in markup are removed.",
  ],
  states: [
    { state: "First render", moves: "Fitted, nothing moves", timing: "none" },
    { state: "Zoom or fit from the toolbar or keys", moves: "The diagram eases to the new view", timing: "180ms, ease in out" },
    { state: "Wheel, pinch or drag", moves: "Follows the hand at once", timing: "none" },
    { state: "Full screen", moves: "The surface fades in", timing: "120ms, ease out" },
    { state: "Drawing", moves: "A spinner and Drawing the diagram, until the renderer answers", timing: "none" },
    { state: "Reduced motion", moves: "Every view change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "The source beside the diagram, in a Diagram | Code pair of tabs." },
    { slug: "tabs", title: "Tabs", note: "Pass them as toolbarStart." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The diagram is a focusable image with your label; + and - zoom, 0 fits, 1 goes to 100% and the arrows pan while it has focus.",
        "The toolbar is a labelled toolbar; every button has a name and its key in a tooltip, and the zoom level is announced politely as it changes.",
        "Full screen is a modal dialog named by its title; Escape closes it and focus goes back to the full screen button.",
        "A failed render is an alert with the message and the source, so the content is never lost.",
        "Give a diagram a text alternative near it when its content matters (the source, or a short summary): an SVG drawing is not read out.",
      ],
    },
    {
      title: "With a renderer",
      paragraphs: [
        "Pass the source and a function that turns it into SVG. The viewer runs it after mount and again when the source changes, aborts the older call, shows a drawing state, and shows a failure with its message and the source. Mermaid stays your dependency. The demo uses a small stand-in that reads lines of A -> B; edit it, or type a line without an arrow to see the error.",
      ],
    },
  ],
  whenToUse: [
    "Mermaid, Graphviz or any SVG diagram in docs and notes: readable inline, pan and zoom, full screen and Copy SVG.",
    "Large charts, maps or screenshots that need zoom without leaving the page.",
  ],
  whenNotToUse: [
    "An editable graph of nodes and edges: use [Node Graph Editor](/docs/node-graph-editor).",
    "A whiteboard people draw on: use [AI Whiteboard](/docs/ai-whiteboard).",
  ],
};

export default meta;
