import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "status-item",
  title: "Status Item",
  description: "A status item for the end of a menu bar: a glyph with a state dot and short text that opens either a menu of rows or a small panel. For work that runs in the background, such as agents, sync or voice input.",
  section: "Components",
  category: "Navigation",
  usedFor: ["Agent fleet status with approvals and retries", "Sync or upload progress", "Voice input on and off", "Quick settings for a background assistant"],
  examples: [
    { title: "Status Item", controls: ["Agents", "Working Needs you Failed All done"], registry: ["status-item", "menu-bar", "button", "progress", "status-dot", "switch"] },
    { title: "Menu style", controls: ["Upload", "Running Finished"], registry: ["status-item", "status-dot"] },
  ],
  registry: ["status-item"],
  props: [
    {
      rows: [
        { name: "label", type: "string", default: "required", description: "Name of the item, read first, e.g. \"Agents\"." },
        { name: "icon", type: "ReactNode", default: "required", description: "16px glyph in the bar." },
        { name: "text", type: "ReactNode", description: "Short text after the glyph: a count, a timer, a percentage." },
        { name: "status", type: '"idle" | "busy" | "blocked" | "failed" | "finished"', description: "A dot on the glyph. Part of the button's name; changes are announced politely." },
        { name: "statusLabel", type: "string", description: "Spoken name of the status in place of Idle, Working, Needs you, Failed or Done (e.g. \"Paused\")." },
        { name: "items + onSelect", type: "MenuItem[] | MenuSection[], (item, event) => void", description: "Menu style: rows exactly as Menu takes them. onSelect runs for enabled leaf rows." },
        { name: "header", type: "ReactNode", description: "Menu style: a line above the rows, such as what is running right now and how far along it is." },
        { name: "children", type: "ReactNode", description: "Panel style: any content in a small dialog. Use either items or children." },
        { name: "width", type: "number", default: "320", description: "Panel style: width in px, capped to the viewport." },
        { name: "align", type: '"start" | "end"', default: '"end"', description: "Panel alignment to the item; end suits items at the right of a bar." },
        { name: "defaultOpen", type: "boolean", default: "false", description: "Panel style: start open without moving focus, for a first look. Later opens move focus into the panel." },
        { name: "open / onOpenChange", type: "boolean / (open) => void", description: "Controlled open state." },
        { name: "className", type: "string", description: "Extra classes on the trigger." },
      ],
    },
  ],
  handles: [
    "Several items side by side, each with its own Tab stop",
    "A status that changes while the panel is closed: the dot changes and a polite announcement says so",
    "Panel content taller than the screen: the panel scrolls inside the viewport",
    "Narrow screens: the panel is capped to the viewport width and stays 8px inside it",
    "Disabled rows in menu style, and switch rows that keep the menu open",
    "A panel that starts open (defaultOpen) leaves focus where it is; Escape or an outside click closes it",
  ],
  states: [
    { state: "Hover", moves: "A light fill under the glyph", timing: "120ms, ease out" },
    { state: "Open", moves: "A firmer fill under the glyph; the panel fades in below", timing: "120ms, ease out" },
    { state: "Working / Needs you", moves: "The dot pings", timing: "1s loop" },
    { state: "Reduced motion", moves: "No ping, no fade", timing: "0ms" },
  ],
  worksWith: [
    { slug: "menu-bar", title: "Menu Bar", note: "Put items in its end slot." },
    { slug: "status-dot", title: "Status Dot", note: "The same states and colours on rows inside the panel." },
    { slug: "progress", title: "Progress", note: "Progress of each background job in the panel." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Each item is a button in the Tab order. Menu style: Enter, Space or Down opens the menu on its first row, Up on its last; the rows work as in Menu, and Escape closes and returns focus. Panel style: Enter or Space opens the panel and moves focus to its first control; Tab walks through the panel and continues after the item; Escape or a click outside closes it and returns focus.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The button's name is the label, the status and the short text (\"Workspace sync, Syncing, 68%\"), so the dot never carries meaning by colour alone. It has aria-haspopup (menu or dialog), aria-expanded and aria-controls. Menu style uses the Menu roles; panel style is a dialog named by the label. Status changes go to a polite live region.",
      ],
    },
  ],
  whenToUse: ["Work that keeps running in the background and needs a glanceable state.", "A few quick actions or toggles for that work, one click from anywhere in the app."],
  whenNotToUse: [
    "Notifications people must act on now: use [Toast](/docs/toast) or an inline alert.",
    "A full set of app commands: use [Menu Bar](/docs/menu-bar) menus.",
    "A floating status that grows into a card at the top of the screen: use [Notch Island](/docs/notch-island).",
  ],
};

export default meta;
