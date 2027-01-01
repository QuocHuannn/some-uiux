import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "saved-views",
  title: "Saved Views",
  description:
    "Named views over a table, list or board. Switch between them as tabs or from a menu; when the filters on screen drift from the saved ones the view says so and offers Save, Discard and Save as new. Views are created, renamed in place, duplicated, made the default and deleted with Undo. Every change shows at once, and a server that refuses one rolls it back with a sentence saying what failed; shared views can be locked.",
  section: "Components",
  category: "Data display",
  usedFor: ["Filter and column presets over orders, tickets, runs or logs", "Personal and shared views of a board or an inbox", "Admin consoles where people return to the same slices of data"],
  examples: [
    { title: "Saved Views", controls: [], registry: ["saved-views"] },
    { title: "Menu and failures", controls: ["Layout", "Menu · Tabs", "Server", "Accepts · Fails"], registry: ["saved-views"] },
  ],
  registry: ["saved-views"],
  props: [
    {
      rows: [
        { name: "views / defaultViews / onViewsChange", type: "SavedView<T>[]", description: "{ id, name, isDefault?, isLocked?, icon?, data? }. `data` is what your screen needs to restore." },
        { name: "activeId / defaultActiveId / onActiveChange", type: "string", description: "The view on screen. Default: the default view, else the first. Apply its data in onActiveChange." },
        { name: "currentData / isEqual / dirty", type: "T / (saved, current) => boolean / boolean", description: "What the screen shows now; it is compared deeply with the active view's data (or with isEqual) to mark unsaved changes. `dirty` overrides." },
        { name: "onSave / onReset", type: "(view) => void | Promise", description: "Save stores currentData in the active view; Discard asks you to put the screen back to the view's data." },
        { name: "onCreate / onRename / onDuplicate / onSetDefault", type: "(view, …) => void | Promise", description: "Persist each change. A promise marks the view busy; a rejection undoes the change and explains." },
        { name: "onDelete", type: "(view) => void | Promise", description: "Runs once the six-second Undo window closes (at once on unmount)." },
        { name: "onError", type: "(error, action) => void", description: "Called after a rejected callback has been rolled back." },
        { name: "variant", type: "\"tabs\" | \"select\"", default: "\"tabs\"", description: "A row of tabs, or one menu button for tight toolbars." },
        { name: "allowCreate / allowRename / allowDuplicate / allowDelete / allowSetDefault", type: "boolean", default: "true", description: "Turn actions off." },
        { name: "announce / aria-label", type: "boolean / string", default: "true / \"Saved views\"", description: "Polite announcements of every change; the name of the tab list or menu." },
        { name: "isViewDirty / sameViewData / viewNameProblem / uniqueViewName / removeView / restoreView", type: "pure functions", description: "The comparison, name checks and list edits on their own." },
      ],
    },
  ],
  handles: [
    "Tabs follow the arrow keys (Home and End jump); F2 or a double-click renames, Delete deletes with Undo; the options button beside the active tab holds Rename, Duplicate, Open by default and Delete.",
    "Rename happens in place: Enter keeps the name, Escape restores it; an empty name, one over 40 characters or another view's name is refused with the reason.",
    "New view copies what is on screen, names itself View N and opens its name for editing.",
    "Unsaved changes show as an amber dot on the view and a bar with Discard, Save as new and Save; locked views offer only Save as new.",
    "A rejected callback rolls back exactly that change (a rename, a new view, a default, a save) and says “Couldn't rename “…”. The change was undone.”",
    "Focus never drops: after a delete it moves to the view shown next, after Undo to the restored view, after a rename, save or discard back to the view.",
    "At 390px the tab row scrolls sideways and the unsaved bar wraps under it.",
  ],
  states: [
    { state: "Unsaved", moves: "Amber dot on the view; the action bar appears", timing: "instant" },
    { state: "Busy", moves: "The view pulses and reads aria-busy until the callback settles", timing: "pulse, off under reduced motion" },
    { state: "Rolled back", moves: "Red sentence with Dismiss under the bar", timing: "180ms rise" },
    { state: "Deleted", moves: "The view leaves; “Deleted …” with Undo for six seconds", timing: "180ms rise" },
    { state: "Renaming", moves: "The tab becomes a field sized to the name", timing: "instant" },
    { state: "Reduced motion", moves: "No pulse and no rise", timing: "0ms" },
  ],
  worksWith: [
    { slug: "data-grid", title: "Data Grid", note: "Pairs with it: views over the grid's filters, sort and columns." },
    { slug: "filter-chips", title: "Filter Chips", note: "Pairs with it: the filters a view saves." },
    { slug: "menu", title: "Menu", note: "Used by it: view options and the menu layout." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "In the tabs layout the views are a tablist with one tab in the Tab order; each tab's name includes “default”, “locked” and “unsaved changes” when they apply. The options button and New view follow the tablist. In the menu layout the views are radio items in a kit Menu, with the options for the active view under them. Every change, rollback and Undo is announced in a polite live region; the rename field points at its problem with aria-describedby.",
      ],
    },
  ],
  whenToUse: ["People come back to the same filtered slices of a large table or board and want to name them."],
  whenNotToUse: ["One-off filtering: [Filter Chips](/docs/filter-chips) alone are enough.", "Switching between a few fixed screens: use a [Segmented Control](/docs/segmented-control) or tabs."],
};

export default meta;
