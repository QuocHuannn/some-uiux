import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tool-dock",
  title: "Tool Dock",
  description:
    "A floating bar of tools that stay chosen, like the pointer, pen and shapes of a canvas editor. One tint glides to the chosen tool, a label with its shortcut glides above whatever the mouse or the keyboard is on, related tools share a slot that grows a tray out of the dock, and the order can be dragged or moved with Alt and the arrows.",
  section: "Components",
  category: "Actions",
  usedFor: ["The tool bar of a canvas, whiteboard or diagram editor", "Mode switching in a media or annotation editor", "Brush, shape or connector families under one slot", "A tool set people arrange to their own order"],
  examples: [
    { title: "Tool Dock", controls: ["Reorder", "Drag and Alt+arrows · Fixed", "Unread", "None · 2 · 9 · 128"], registry: ["tool-dock"] },
    { title: "Edge cases", controls: [], registry: ["tool-dock"] },
  ],
  registry: ["tool-dock"],
  props: [
    {
      rows: [
        { name: "items", type: "ToolDockItem[]", description: "{ id, label, icon, shortcut?, badge?, badgeLabel?, disabled?, items? } in order. items makes the entry a group with a tray; groups do not nest." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "Id of the selected tool or group member. Controlled or uncontrolled." },
        { name: "onValueChange", type: "(id: string) => void", description: "A tool or a group member was chosen." },
        { name: "onItemsChange", type: "(items, { type: \"move\", id, index }) => void", description: "Turns on reordering: drag a slot sideways, or Alt with the arrow keys. Store the next order; ignoring it puts every slot back." },
        { name: "label", type: "string", default: "\"Tools\"", description: "Accessible name of the toolbar." },
        { name: "className", type: "string", description: "Extra class on the root (the dock itself; the tray and the label rise above it)." },
        { name: "shortcut", type: "string", description: "On an item: a key hint shown in the label and read in the name. The dock does not bind keys; handle them on the page." },
        { name: "badge / badgeLabel", type: "number / string", default: "— / \"new\"", description: "On an item: a count in the slot's corner that rolls when it changes, caps at 99+ and scales away at 0; read as \"7 unread\"." },
      ],
    },
  ],
  handles: [
    "One tab stop for the dock: the arrows walk it (wrapping, right-to-left aware), Home and End jump to the ends",
    "A group shows its chosen member; pressing it selects that member and opens or closes the tray, ArrowUp opens the tray on the chosen member",
    "In a tray the arrows walk the members; Enter picks one, closes the tray and gives focus back to the group; ArrowDown, Escape, Tab or a press outside close it",
    "The label shows after a short rest of the mouse, then stays warm so the next slot answers at once; keyboard focus shows it straight away; touch never shows it",
    "A drag needs 6px of sideways travel, so a tap still selects; a vertical swipe over the dock keeps scrolling the page",
    "Alt with the arrows moves the focused slot and keeps focus on it; every move glides from where the slots were drawn",
    "A tray wider than the dock floats free above its middle instead of joining it",
    "A dock wider than its container scrolls sideways inside itself",
  ],
  states: [
    { state: "Select", moves: "The tint glides to the chosen slot", timing: "glide spring" },
    { state: "Press", moves: "The slot dips to 90% and springs back with a little overshoot", timing: "120ms down, pop spring up" },
    { state: "Label", moves: "Fades in over the slot, then glides between slots", timing: "360ms first rest, 120ms fade, glide spring" },
    { state: "Group member change", moves: "The slot's glyph crossfades from a short blur and 80% scale", timing: "280ms ease out" },
    { state: "Tray", moves: "Grows up out of the dock from 94% with its members rising one after another; closes with a quick fade", timing: "pop spring, 28ms apart; 120ms" },
    { state: "Reorder", moves: "The dragged slot follows the hand lifted on a shadow while neighbours step aside; on release everything glides into place", timing: "glide" },
    { state: "Badge", moves: "Digits roll; at 0 the badge scales away", timing: "420ms; pop spring" },
    { state: "Reduced motion", moves: "Tint, label and slots jump; the tray only fades; no press dip or blur", timing: "120ms fades" },
  ],
  worksWith: [
    { slug: "floating-button-group", title: "Floating Button Group", note: "Alternative: actions that run once (undo, share) instead of tools that stay chosen." },
    { slug: "segmented-control", title: "Segmented Control", note: "Alternative: two to four inline options with text labels." },
    { slug: "floating-dock", title: "Floating dock", note: "Pairs with it: pin the tool dock to a corner of the canvas with the safe area kept clear." },
    { slug: "speed-dial", title: "Speed Dial", note: "Alternative: a single create button that fans out a few actions." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The dock is a horizontal toolbar with a roving tabindex. A plain tool is a toggle button with aria-pressed; a group is a button with aria-expanded and aria-controls pointing at its tray, a labelled group that is inert while closed. Names carry the shortcut and the count (\"Comments, C, 2 unread\"). A group slot is announced with the group name, then the member it currently shows (\"Shapes: Ellipse, O\"), and ends in \"selected\" while one of its members is the chosen tool. The gliding label is aria-hidden, since the names already say the same, and unavailable tools keep their place with aria-disabled.",
      ],
    },
    {
      title: "Tool Dock, Floating dock and Media dock",
      paragraphs: ["Floating dock and Media dock are containers pinned to a corner (a player, a call); Tool Dock is the bar of tools itself. They combine: a Tool Dock can sit inside a Floating dock."],
    },
  ],
  whenToUse: ["A floating set of tools or modes where one stays chosen, such as the tools of a canvas editor."],
  whenNotToUse: [
    "Two to four inline choices: use a [Segmented Control](/docs/segmented-control).",
    "Actions that run once and do not stay selected: use a [Floating Button Group](/docs/floating-button-group).",
    "Switching between the main sections of an app: use [Tabs](/docs/tabs).",
  ],
};

export default meta;
