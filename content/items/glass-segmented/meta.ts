import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glass-segmented",
  title: "Glass Segmented",
  description:
    "A segmented control made for photos, maps and charts. The track is glass and the chosen segment sits under a liquid drop: its leading edge races ahead while the trailing edge catches up, so it stretches and thins between segments. Drag the chosen segment and fling it; its speed picks where it lands.",
  section: "Components",
  category: "Actions",
  usedFor: ["View modes over a photo or a model output", "Export or unit toggles on a preview: PNG, PDF, CSV", "A range filter on a hero chart", "Layout toggles on a media screen"],
  examples: [
    { title: "Glass Segmented", controls: ["Size", "Small · Medium", "Width", "Fit content · Full width"], registry: ["glass-segmented"] },
    { title: "Edge cases", controls: [], registry: ["glass-segmented"] },
  ],
  registry: ["glass-segmented"],
  props: [
    {
      rows: [
        { name: "options", type: "GlassSegmentedOption[]", description: "{ value, label, icon?, badge?, disabled? } in order. badge shows a small count in the primary colour; 0 or empty hides it." },
        { name: "label", type: "string", description: "Accessible name of the group (required)." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (value: string) => void", description: "Controlled or uncontrolled. Uncontrolled starts on the first enabled option. onValueChange fires for presses, keys and drags. A value that matches no option hides the drop." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "36px or 44px tall." },
        { name: "fullWidth", type: "boolean", default: "false", description: "Fill the container with equal segments; labels that do not fit are cut with an ellipsis. Without it each segment is as wide as its label." },
        { name: "className / style", type: "-", description: "On the radiogroup." },
      ],
    },
  ],
  handles: [
    "Arrow keys choose the previous or next enabled segment and move focus, wrapping (right-to-left aware); Home and End choose the ends",
    "One tab stop: the chosen segment, or the first enabled one when nothing matches",
    "Drag starts only on the chosen segment after 5px, so presses elsewhere stay plain presses; it resists past either end and skips disabled segments on release",
    "A quick flick carries the drop on in the direction of the throw before it picks the nearest segment",
    "touch-action pan-y: a vertical swipe that starts on the control still scrolls the page",
    "Segments are measured after layout and on resize; a resize puts the drop in place at once",
  ],
  states: [
    { state: "First render", moves: "The drop appears on the chosen segment", timing: "none" },
    { state: "Choose", moves: "The leading edge races to the new segment and the trailing edge follows; the drop thins while long and settles round", timing: "two springs: lead 560/42, trail 210/27" },
    { state: "Retarget mid-flight", moves: "Both edges turn from where they are, keeping their speed", timing: "same springs" },
    { state: "Drag and fling", moves: "The drop follows the hand with the same lag, then carries on at the release speed into its segment", timing: "springs with the hand's speed" },
    { state: "Reduced transparency / no backdrop-filter", moves: "The track turns solid", timing: "none" },
    { state: "Reduced motion", moves: "The drop jumps and a drag tracks the hand directly", timing: "0ms" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "Alternative: the compact control for forms, toolbars and plain surfaces." },
    { slug: "glass-surface", title: "Glass Surface", note: "The material of the track." },
    { slug: "glass-menu", title: "Glass Menu", note: "Actions over the same picture." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Assistive tech meets a radiogroup holding one radio per segment, aria-checked on the chosen one, and a single roving tab stop. The drop is decorative SVG, hidden from assistive tech, and the chosen label is drawn at full strength while the others are dimmed, so the choice does not rest on the drop alone.",
        "The track uses the thick glass material so the labels keep their contrast on busy pictures, and it turns solid with reduced transparency.",
      ],
    },
    {
      title: "Glass Segmented or Segmented Control",
      paragraphs: [
        "Segmented Control is the small, quiet control for forms, filters and panels on plain surfaces, with a tablist mode. Glass Segmented is larger and touch-first, for two to five views over imagery, where the drop can be pushed around with a finger.",
      ],
    },
  ],
  whenToUse: ["Two to five short, mutually exclusive views over a photo, a map or a chart."],
  whenNotToUse: [
    "Forms and panels on plain surfaces: use a [Segmented Control](/docs/segmented-control).",
    "Six or more choices, or wordy ones: [Tabs](/docs/tabs) or a select read better.",
  ],
};

export default meta;
