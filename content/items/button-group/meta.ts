import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "button-group",
  title: "Button Group",
  description: "Related actions joined into one surface with hairline dividers: one soft highlight glides between segments, the pressed segment answers in place, a label can change (Share to Copied) without resizing, a chevron opens more actions, and labels fold into their icons when the row runs out of room.",
  section: "Components",
  category: "Actions",
  usedFor: ["Share, Duplicate, Archive and More on a document", "A zoom control with a live value", "Save and Preview as the main actions of an editor", "Formatting controls in a vertical stack"],
  examples: [
    { title: "Button Group", controls: ["Size", "Small Medium"], registry: ["button-group"] },
    { title: "Narrow and vertical", controls: ["Container", "Wide Narrow"], registry: ["button-group"] },
  ],
  registry: ["button-group"],
  props: [
    {
      rows: [
        { name: "items", type: "ButtonGroupItem[]", description: "{ id, label, reserve?, icon?, iconOnly?, content?, onSelect?, href?, disabled? }. Required." },
        { name: "reserve", type: "string[]", description: "Per item: the other labels it can show; the segment keeps the widest so a change never resizes it." },
        { name: "content", type: "ReactNode", description: "Per item: visible content instead of the label (a live value); the label stays the name." },
        { name: "iconOnly", type: "boolean", description: "Per item: only the icon; the label names it and shows in a tooltip." },
        { name: "href", type: "string", description: "Per item: render the segment as a link." },
        { name: "menu", type: "{ label, items: DropdownItem[], onSelect? }", description: "A trailing chevron segment that opens a Menu with these rows." },
        { name: "label", type: "string", description: "Names the group. Required." },
        { name: "variant", type: '"outline" | "solid"', default: '"outline"', description: "A card chip with a hairline ring, or the primary fill for a view's main actions." },
        { name: "size / orientation", type: '"sm" | "md" / "horizontal" | "vertical"', default: '"md" / "horizontal"', description: "28 or 32px, the same as Button." },
        { name: "collapseLabels", type: "boolean", default: "true", description: "A row that overflows drops the labels of segments with an icon, and brings them back when there is room." },
        { name: "disabled / className", type: "boolean / string", description: "Disables every segment and the menu." },
      ],
    },
  ],
  handles: [
    "One highlight under the pointer's segment, the pressed one on touch, the open menu's chevron, or keyboard focus; dividers beside it step aside",
    "Pointer moves glide on the indicator spring, keyboard moves land at once, a disabled segment under the pointer shows nothing",
    "Tab visits every segment; arrows along the orientation, Home and End move too (mirrored in right-to-left)",
    "Disabled segments stay focusable with aria-disabled, so keyboard users can find them",
    "A label that changes right after its press (Copied) is announced once",
    "The highlight follows its segment through label changes, folding labels and late fonts",
  ],
  states: [
    { state: "Hover / focus", moves: "The highlight glides to the segment and fades in", timing: "glide spring, 120ms fade" },
    { state: "Press", moves: "The highlight deepens; the segment's content dips to 97%", timing: "120ms, spring back" },
    { state: "Label change", moves: "The new word settles with a 4px rise inside a fixed width", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "The highlight jumps; no dip, no rise", timing: "0ms" },
  ],
  worksWith: [
    { slug: "split-button", title: "Split Button", note: "One main action and its variants behind a chevron." },
    { slug: "toggle-group", title: "Toggle Group", note: "When the segments are choices that stay pressed." },
    { slug: "floating-button-group", title: "Floating Button Group", note: "A toolbar of separate buttons over content, with one Tab stop." },
  ],
  notes: [
    {
      title: "Button Group, Floating Button Group or Toggle Group",
      paragraphs: [
        "Button Group joins two to five related actions on a page into one control (role group, a Tab stop per segment). Floating Button Group is a toolbar of separate buttons that floats over content, with one Tab stop and arrow keys, separators and mode buttons. Toggle Group is for choices that stay pressed (bold, alignment, a view).",
      ],
    },
    { title: "Accessibility", paragraphs: ["The group is named by label. Segments are buttons or links; icon-only and folded segments are named by their label. The highlight is decoration: every segment also has its own visible focus ring."] },
  ],
  whenToUse: ["A small set of related actions that belong together on a page or a card header."],
  whenNotToUse: ["Choices that stay selected: use [Toggle Group](/docs/toggle-group).", "A floating toolbar over a canvas or a selection: use [Floating Button Group](/docs/floating-button-group)."],
};

export default meta;
