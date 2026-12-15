import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "floating-button-group",
  title: "Floating Button Group",
  description: "A toolbar of separate soft buttons in a quiet or raised tray: one shared highlight morphs from button to button as the pointer or arrow keys move, sinks while pressed and fades when the pointer leaves. Separators, mode buttons, labels that change without resizing, and tooltips with shortcut hints.",
  section: "Components",
  category: "Actions",
  usedFor: ["A board or canvas toolbar", "A zoom and view rail", "A floating toolbar over a selection", "Rewrite actions over selected text"],
  examples: [
    { title: "Floating Button Group", controls: ["Size", "Small Medium"], registry: ["floating-button-group"] },
    { title: "Over content", controls: ["Direction", "LTR RTL"], registry: ["floating-button-group"] },
  ],
  registry: ["floating-button-group"],
  props: [
    {
      rows: [
        { name: "items", type: "(FloatingButtonGroupAction | { type: \"separator\" })[]", description: "Actions { id, label, icon?, iconOnly?, onSelect?, disabled?, pressed?, shortcut?, reserveLabels? } and separators. Required." },
        { name: "pressed", type: "boolean", description: "Per action: a mode it switches on; sets aria-pressed and keeps a tint." },
        { name: "shortcut", type: "string", description: "Per action: a hint in the tooltip (⌘Z). The key is not bound." },
        { name: "reserveLabels", type: "string[]", description: "Per action: other labels it can show; the button keeps the widest." },
        { name: "label", type: "string", description: "Names the toolbar. Required." },
        { name: "variant", type: '"muted" | "floating"', default: '"muted"', description: "A quiet tint on the page, or a raised tray with a shadow over content." },
        { name: "size / orientation", type: '"sm" | "md" / "horizontal" | "vertical"', default: '"md" / "horizontal"', description: "28 or 32px buttons (36 / 40 on touch)." },
        { name: "iconOnly", type: "boolean", default: "false", description: "Every action shows only its icon; its own iconOnly wins." },
        { name: "tooltipSide", type: '"top" | "bottom" | "left" | "right"', description: "Default top for a row, right for a column." },
        { name: "onAction / className", type: "(id) => void / string", description: "Called after the action's own onSelect." },
      ],
    },
  ],
  handles: [
    "One Tab stop (roving tabindex) that remembers the last button; arrows wrap and skip disabled buttons, Home and End jump",
    "Arrow keys follow the reading direction in a right-to-left page",
    "Pointer moves glide the highlight; keyboard moves land it at once and take it back until the pointer moves",
    "Moving onto a tooltip counts as leaving the tray, so the highlight never stays behind",
    "Disabled buttons stay focusable with aria-disabled and do nothing",
    "A row wider than its container scrolls sideways inside the tray, never the page, and fades the edge where more buttons wait; focus brings each button into view clear of the fade",
  ],
  states: [
    { state: "Hover / focus", moves: "The highlight morphs in position and size to the button", timing: "glide spring, 120ms fade" },
    { state: "Press", moves: "The highlight deepens and sinks to 96.5%", timing: "120ms" },
    { state: "Mode on", moves: "An accent tint behind the button", timing: "120ms" },
    { state: "Reduced motion", moves: "The highlight jumps; no sink", timing: "0ms" },
  ],
  worksWith: [
    { slug: "button-group", title: "Button Group", note: "Joined segments for a few actions on a page." },
    { slug: "tooltip", title: "Tooltip", note: "TooltipGroup shares one tooltip across a custom toolbar." },
    { slug: "action-bar", title: "Action Bar", note: "Bulk actions on a selection, with a count and Undo." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A role toolbar named by label and its orientation. Icon-only buttons are named by their label and show it in a tooltip on hover and focus, with the shortcut hint. Mode buttons report aria-pressed. Every button has its own focus ring as well as the highlight.",
      ],
    },
  ],
  whenToUse: ["A compact set of tools that float over a canvas, a selection or media."],
  whenNotToUse: ["Bulk actions on selected rows: use [Action Bar](/docs/action-bar).", "Choices that stay pressed: use [Toggle Group](/docs/toggle-group)."],
};

export default meta;
