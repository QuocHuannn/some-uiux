import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "highlighter",
  title: "Highlighter",
  description: "A hand-drawn mark on a phrase in your copy: marker highlight, underline, box, circle, strike-through, cross-out or brackets, drawn in SVG as it scrolls into view.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Highlighter",
      controls: ["Action", "Highlight Underline Circle Box Strike Cross Bracket"],
      registry: ["highlighter"],
    },
  ],
  registry: ["highlighter"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The phrase. It stays real, selectable text: links and screen readers work as usual." },
        { name: "action", type: "\"highlight\" | \"underline\" | \"box\" | \"circle\" | \"strike\" | \"cross\" | \"bracket\"", default: "\"highlight\"", description: "The mark. Highlight, underline and strike follow each wrapped line; the others go around the whole phrase." },
        { name: "color", type: "string", default: "marker yellow / var(--su-brand, var(--chart-1))", description: "Any CSS colour or variable. The default highlight is an opaque yellow tuned for each theme, so text on it keeps AA contrast." },
        { name: "strokeWidth", type: "number (px)", default: "2", description: "Line width of the line marks (the highlight is as tall as the line)." },
        { name: "duration / delay", type: "number (ms)", default: "800 / 0", description: "Time to draw the whole mark (all passes and lines, by length); wait before drawing." },
        { name: "iterations", type: "number", default: "2", description: "Times the pen goes over the mark, each pass a little off the last." },
        { name: "padding", type: "number (px)", default: "by action", description: "Space between the text and the mark: 2 for highlight, 4 for box and brackets, 6 for circle, 0 otherwise. Circle also adds .3em of inline padding around the phrase, so the ring has room between the words beside it." },
        { name: "trigger", type: "\"view\" | \"mount\"", default: "\"view\"", description: "Draw when the phrase scrolls into view, or as soon as it mounts." },
        { name: "seed", type: "number", default: "1", description: "The wobble. The same seed draws the same shape on every render." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the drawing where it is. It also holds offscreen and in hidden tabs." },
        { name: "className", type: "string", description: "On the root, an inline span." },
        { name: "Accessibility", type: "-", description: "The SVG is aria-hidden and the text is untouched, so the mark is decoration: do not let it carry meaning alone (say \"removed\", do not only strike it). prefers-reduced-motion shows the mark drawn." },
        { name: "Layout", type: "-", description: "The SVG has no size and sits at its static place, so the line never moves. It redraws (without animating) when the text reflows or the fonts arrive." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Pointing at the phrase that matters in a headline or a paragraph of marketing copy.",
    "Showing what changed in a sentence (a struck-out old value next to the new one, with words that say so).",
  ],
  whenNotToUse: [
    "Search matches or selection: use a real <mark> with a plain background.",
    "Emphasis inside product UI and forms: use weight or colour, not a sketch.",
  ],
};

export default meta;
