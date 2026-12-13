import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "use-case-rail",
  title: "Use Case Rail",
  description: "A sideways rail of use case chips that drives one screen: each chip shows what the product does in that situation. It steps through the cases by itself until the visitor touches it, and the arrow keys move along the rail.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Landing page by audience", "Use cases section", "Templates showcase", "Industry pages"],
  examples: [{ title: "Use Case Rail", controls: ["Chips", "Soft Outline"], registry: ["use-case-rail"] }],
  registry: ["use-case-rail"],
  props: [
    {
      rows: [
        { name: "items", type: "{ id, label, icon? }[]", description: "The cases in rail order, each with an optional 16px glyph." },
        { name: "children", type: "(item, index) => ReactNode", description: "Draws the panel for the case that is active." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (id) => void", default: "first", description: "The active case, controlled or not." },
        { name: "autoplay", type: "number", default: "5200", description: "Ms per case while it steps by itself; 0 turns it off. The first press, key or touch stops it for good." },
        { name: "label", type: "string", default: "\"Use cases\"", description: "Accessible name of the rail." },
        { name: "variant", type: "\"soft\" | \"outline\"", default: "\"soft\"", description: "Filled chips, or outlined ones that hold up on a busy background." },
        { name: "align", type: "\"center\" | \"start\"", default: "\"center\"", description: "Centre the chips when they all fit, or start them at the left." },
        { name: "panelClassName", type: "string", description: "Class of the panel, for its width and spacing." },
      ],
    },
  ],
  handles: [
    "Steps through the cases on its own, with a hairline filling under the active chip to show the time left.",
    "Stops stepping for good on the first press, key or touch, so it never moves under a visitor who is reading.",
    "Scrolls the rail so the active chip stays in view, and fades the edges only on the side that has more chips.",
    "Moves with Left, Right, Home and End as a tablist, and labels the panel by its chip.",
    "Holds when off screen, in a hidden tab or with its Pause button; no autoplay and no rise under reduced motion.",
  ],
  states: [
    { state: "Stepping", moves: "The hairline under the active chip fills, then the next case follows", timing: "autoplay ms, linear" },
    { state: "Case change", moves: "The new panel rises 6px and fades in", timing: "180ms, ease out" },
    { state: "First press or key", moves: "Autoplay stops", timing: "at once" },
    { state: "Off screen, hidden tab, Pause", moves: "Autoplay holds", timing: "none" },
    { state: "Reduced motion", moves: "No autoplay, no rise", timing: "none" },
  ],
  worksWith: [
    { slug: "marquee", title: "Marquee", note: "Its Pause button comes from here." },
    { slug: "tabs", title: "Tabs", note: "The same pattern for switching app views." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The rail is a tablist with automatic activation: Left and Right move and select, Home and End jump to the ends. Only one chip is in the tab order.",
        "The panel is a tabpanel labelled by its chip, and a visible Pause button is there while it steps by itself.",
      ],
    },
  ],
  whenToUse: [
    "One product screen that tells a different story for each use case, picked from a row of chips.",
    "A landing section that walks through the cases by itself until the visitor takes over.",
  ],
  whenNotToUse: [
    "Switching between views inside an app: use [Tabs](/docs/tabs).",
    "Two or three short options in a form: use [Segmented Control](/docs/segmented-control).",
  ],
};

export default meta;
