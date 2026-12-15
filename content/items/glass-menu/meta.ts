import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glass-menu",
  title: "Glass Menu",
  description:
    "An action menu for things that sit over a photo or a colourful canvas. The trigger is a glass pill that grows into the panel as one piece of glass, a soft pill glides between rows, a submenu slides in place with a back row, and closing folds the panel back into the trigger.",
  section: "Components",
  category: "Overlays",
  usedFor: ["Actions on a generated image or a photo", "A title menu over a canvas or a map", "Card actions on a media grid", "Quick actions over a video frame"],
  examples: [
    { title: "Glass Menu", controls: ["Align", "Start · End", "Backdrop", "Photo · Colour"], registry: ["glass-menu"] },
    { title: "Edge cases", controls: [], registry: ["glass-menu"] },
  ],
  registry: ["glass-menu"],
  props: [
    {
      rows: [
        { name: "sections", type: "GlassMenuSection[]", description: "{ id, label?, items } in order. Sections are split by a hairline; label adds a quiet heading." },
        { name: "children", type: "ReactNode", description: "What the trigger shows: a short label, an icon, or both." },
        { name: "label", type: "string", default: "\"Actions\"", description: "Accessible name of the menu." },
        { name: "triggerLabel", type: "string", description: "Accessible name of the trigger when it shows only an icon." },
        { name: "chevron", type: "boolean", default: "true", description: "A chevron after the trigger content; it turns while the menu is open." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open: boolean) => void", default: "– / false / –", description: "Controlled or uncontrolled open state." },
        { name: "onSelect", type: "(id: string, item: GlassMenuItem) => void", description: "Called with the chosen row. A row with items opens its submenu instead." },
        { name: "align", type: "\"start\" | \"end\"", default: "\"start\"", description: "The trigger edge the panel grows from. Use end for a trigger in a right-hand corner." },
        { name: "width", type: "number", default: "256", description: "Panel width in px, capped to the viewport and never narrower than the trigger." },
        { name: "className / style", type: "-", description: "On the root, an inline box the size of the trigger. Position it with these; the panel grows over what is around it." },
      ],
    },
    {
      title: "GlassMenuItem",
      rows: [
        { name: "id / label", type: "string / string", description: "Stable id passed to onSelect, and the row text, which typeahead matches." },
        { name: "icon", type: "ReactNode", description: "A 16px icon. It takes the primary colour while the row is highlighted." },
        { name: "shortcut", type: "string", description: "Key hint drawn at the row's end, e.g. \"⌘D\". Purely visual: wire the shortcut yourself." },
        { name: "checked", type: "boolean", description: "Makes the row a checkbox item with a check. Leave undefined for plain actions." },
        { name: "keepOpen", type: "boolean", description: "Picking the row leaves the panel up, so several checkable rows can be toggled in one go." },
        { name: "danger / disabled", type: "boolean / boolean", description: "Destructive colour; skipped by the keyboard and ignores presses." },
        { name: "items", type: "GlassMenuItem[]", description: "Child rows. Picking the parent swaps the panel to them under a row that goes back; children cannot nest further." },
      ],
    },
  ],
  handles: [
    "Enter, Space or ArrowDown on the trigger opens on the first row, ArrowUp on the last; a press opens with nothing highlighted and focus on the menu",
    "ArrowUp and ArrowDown move the highlight and focus, skipping disabled rows and wrapping; Home and End jump to the ends",
    "Typing jumps to the next row starting with the typed letters; repeating one letter cycles through its rows",
    "ArrowRight, Enter or Space opens a submenu; ArrowLeft, Escape or the back row returns to the parent row",
    "Escape closes and Tab closes, both returning focus to the trigger; a press outside closes without taking focus from what was pressed",
    "Checkable rows with keepOpen toggle and stay up; any other pick dismisses the panel and puts focus back on the trigger",
    "The panel never grows wider than the viewport, and child rows replace the parent rows inside it instead of flying out, so a 320px screen works",
  ],
  states: [
    { state: "Open", moves: "The trigger's glass opens out to the panel's size and corners; rows fade and sharpen a beat later", timing: "glide spring; rows 70ms later" },
    { state: "Highlight", moves: "The pill glides to the row under the mouse or the keyboard; the row's icon turns primary", timing: "glide spring" },
    { state: "Submenu", moves: "Rows slide out in the direction of travel as the submenu slides in; the glass follows the new height", timing: "glide spring" },
    { state: "Close", moves: "Rows fade, the glass folds back into the trigger, and the trigger label returns", timing: "glide spring" },
    { state: "Reduced transparency / no backdrop-filter", moves: "The glass turns solid in the page colour", timing: "none" },
    { state: "Reduced motion", moves: "The panel and the submenu appear in place and the pill jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "menu", title: "Menu", note: "Alternative: the general dropdown for buttons on plain surfaces, with radio items, descriptions, links and flyout submenus." },
    { slug: "glass-surface", title: "Glass Surface", note: "The material under the trigger and the panel." },
    { slug: "context-menu", title: "Context Menu", note: "Alternative: actions on right click or long press." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The trigger button announces a menu popup (aria-haspopup) and whether it is expanded; while open its aria-controls names the menu. Plain rows use role menuitem; checkable ones use menuitemcheckbox and report aria-checked. A parent row carries aria-haspopup and aria-expanded, and its children sit in a labelled group that starts with the row going back.",
        "DOM focus follows the highlight, so assistive tech reads each row as you move; when nothing is highlighted, the menu element itself is focused. The ring appears for keyboard focus only; the pill shows the current row either way.",
        "The panel uses the thick glass material so small text keeps its contrast on busy pictures, and it turns solid when the reader asks for less transparency.",
      ],
    },
    {
      title: "Glass Menu or Menu",
      paragraphs: [
        "Menu floats in a portal next to any trigger, flips at the viewport edges, and covers radio items, descriptions, links and side flyouts. Glass Menu renders in place as one surface with its trigger, so it belongs on media where the glass reads against the picture, with short actions and at most one submenu level.",
      ],
    },
  ],
  whenToUse: ["A compact set of actions on a photo, a generated image, a card or a canvas, where the picture should stay visible around the menu."],
  whenNotToUse: [
    "A plain surface with nothing behind it: use a [Menu](/docs/menu).",
    "Navigation between pages: use [Tabs](/docs/tabs) or a site header.",
    "Deep hierarchies or long lists: use a [Command Menu](/docs/command-menu).",
  ],
};

export default meta;
