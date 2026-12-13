import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "menu-bar",
  title: "Menu Bar",
  description: "A row of application menus (the app's own menu, File, Edit, View, Run, Help) for desktop-style AI apps. It follows the WAI-ARIA menubar pattern: the arrow keys walk the bar, open a menu and slide to its neighbours, and each menu has shortcuts, checks, radios and submenus.",
  section: "Components",
  category: "Navigation",
  usedFor: ["The top bar of a desktop or desktop-like AI app", "Commands with shortcuts grouped by area", "View toggles and a model picker that stay one click away", "Web IDEs and editors that need a classic menu"],
  examples: [{ title: "Menu Bar", controls: [], registry: ["menu-bar", "menu"] }],
  registry: ["menu-bar"],
  props: [
    {
      rows: [
        { name: "menus", type: "MenuBarMenu[]", default: "required", description: "Each menu: id, label, items (rows exactly as Menu takes them), and optional strong (semibold title for the app menu), icon (glyph in place of the title) and disabled." },
        { name: "onSelect", type: "(item, menu, event) => void", default: "required", description: "An enabled leaf row was picked. The menu closes and focus returns to its title, unless the row keeps it open (checkbox and switch rows)." },
        { name: "aria-label", type: "string", default: "required", description: "Name of the menubar, e.g. the app's name." },
        { name: "start", type: "ReactNode", description: "Content before the menus, such as a mark. Not part of the menubar." },
        { name: "end", type: "ReactNode", description: "Content pushed to the far end: Status Items, a clock. Not part of the menubar, so it keeps its own Tab stops." },
        { name: "openMenu / onOpenMenuChange", type: "string | null / (id) => void", description: "The open menu's id, controlled; null when all are closed." },
        { name: "className", type: "string", description: "Extra classes on the bar (height, background, border)." },
      ],
    },
  ],
  handles: [
    "Many menus on a narrow screen: the titles scroll sideways inside the bar, never the page",
    "Menus near the right edge: panels flip and stay 8px inside the viewport",
    "Submenus (Open recent, Model) open to the right and flip left at the edge",
    "Disabled rows and disabled menus: focusable and announced, never run or opened",
    "Checkbox, radio and switch rows read their checked state from your data",
    "A tap on a touch screen opens or closes a menu; hover switching is for a mouse only",
    "Long row labels truncate inside the panel's 320px maximum",
  ],
  states: [
    { state: "Hover", moves: "A light fill under the title; with a menu open, hovering another title opens it instead", timing: "120ms, ease out" },
    { state: "Open", moves: "The title keeps a firmer fill; the panel fades in under it", timing: "120ms, ease out" },
    { state: "Close", moves: "The panel fades out", timing: "80ms" },
    { state: "Reduced motion", moves: "Panels appear and disappear at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "status-item", title: "Status Item", note: "Status items in the end slot: agents, sync, voice." },
    { slug: "menu", title: "Menu", note: "Each menu is a Menu, so rows take the same shape everywhere." },
    { slug: "command-menu", title: "Command Menu", note: "Searchable access to the same commands." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The bar is one Tab stop. On a title, Left and Right move to the previous and next title (wrapping), Home and End to the first and last, and a letter to the next title that starts with it. Enter, Space or Down opens the menu on its first row (or its checked row); Up opens it on the last row.",
        "In an open menu, Up and Down move through the rows, Home and End jump, and typing moves to a matching row. Right opens a submenu; on any other row it closes the menu and opens the next one in the bar. Left closes a submenu, or in a top menu opens the previous one. Enter or Space runs the row. Escape closes the menu and returns focus to its title; Tab closes it and moves on.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The titles sit in an element with role menubar; each title is a menuitem with aria-haspopup, aria-expanded and aria-controls pointing at its open menu. Panels use role menu with menuitem, menuitemcheckbox and menuitemradio rows, groups named by their section labels, and separators between sections. The highlighted row is exposed with aria-activedescendant.",
        "Shortcut text is shown for reading only; wire the shortcuts themselves in your app.",
      ],
    },
  ],
  whenToUse: ["An app with enough commands to group by area, used for long sessions on a desktop.", "Commands that also have keyboard shortcuts people should discover."],
  whenNotToUse: [
    "A website or a page with a handful of links: use [Site Header](/docs/site-header).",
    "One button with a few actions: use [Menu](/docs/menu).",
    "Commands people search for by name: use [Command Menu](/docs/command-menu).",
  ],
};

export default meta;
