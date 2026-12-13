import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "action-bar",
  title: "Action Bar",
  description: "A floating bar for bulk actions on a selection: the count, a clear button, actions in a toolbar, and Undo after an action that can be undone.",
  section: "Components",
  category: "Actions",
  usedFor: ["Bulk actions on table rows", "Archive or delete many runs", "Move selected files", "Approve several agent requests at once"],
  examples: [{ title: "Action Bar", controls: [], registry: ["action-bar"] }],
  registry: ["action-bar"],
  props: [
    {
      rows: [
        { name: "count", type: "number", description: "How many items are selected; the bar shows while it is above zero (or Undo is on offer)." },
        { name: "onClear", type: "() => void", description: "Clears the selection: the × button and Escape." },
        { name: "actions", type: "ActionBarAction[]", description: "{ id, label, icon?, tone?: \"danger\", disabled?, onSelect }. With an icon, the label folds into it below 640px." },
        { name: "onSelect", type: "() => void | { message, undo } | Promise<…>", description: "A promise spins that button while the others wait; returning { message, undo } offers Undo." },
        { name: "undoTimeout", type: "number", default: "6000", description: "How long Undo stays, ms. Paused while the pointer is on the bar or focus is in it." },
        { name: "noun / nounPlural", type: "string", default: "\"item\"", description: "\"3 runs selected\"." },
        { name: "position", type: "\"fixed\" | \"absolute\"", default: "\"fixed\"", description: "The bottom of the window, or of the nearest positioned parent." },
        { name: "escapeClears", type: "boolean", default: "true", description: "Escape outside text fields, menus and dialogs clears the selection (or dismisses Undo)." },
        { name: "aria-label", type: "string", default: "\"Bulk actions\"", description: "Names the toolbar." }
      ]
    }
  ],
  handles: [
    "Rises in when the selection starts and leaves when it ends, keeping the last count on screen during the exit.",
    "Works as one toolbar: one Tab stop, ArrowLeft and ArrowRight (Home, End) between buttons, RTL aware.",
    "Spins an action's button while its promise runs and holds the other actions until it settles.",
    "Turns into an Undo bar when an action hands back an undo: the message, Undo and Dismiss, a line counting down that pauses on hover and focus, and focus on Undo if it was in the bar.",
    "Announces the selection count, the undo offer and Undone in a status region.",
    "Returns focus to where it came from when the bar goes away with focus inside."
  ],
  states: [
    { state: "First render", moves: "Nothing when nothing is selected; otherwise the bar is in place", timing: "none" },
    { state: "Selection starts", moves: "The bar rises 8px and fades in", timing: "180ms, ease out" },
    { state: "Undo offered", moves: "The content swaps to the message and a line shrinks to zero", timing: "6000ms, linear" },
    { state: "Selection ends", moves: "The bar sinks and fades out", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "A plain fade, no rise; the countdown line is hidden but the timer still runs", timing: "180ms" }
  ],
  worksWith: [
    { slug: "data-table", title: "Data table", note: "Pairs with it: row selection drives count, the bar acts on it." },
    { slug: "checkbox", title: "Checkbox", note: "Used with it: select-all and row checkboxes." },
    { slug: "toast", title: "Toast", note: "Alternative: a toast with Undo when there is no selection bar on screen." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bar is a toolbar named \"Bulk actions\" with a roving tabindex; icon actions keep their label as the accessible name when it folds away on phones. A status region announces the count, the undo offer and the undo. The countdown pauses while the pointer rests on the bar or focus is inside it, so nobody loses Undo while reaching for it (WCAG 2.2.1)."
      ]
    }
  ],
  whenToUse: ["Lists and tables where people select several rows and act on them together."],
  whenNotToUse: ["Actions on one item: put them in the row or a [Menu](/docs/menu).", "Page-level actions: use a toolbar in the page header."]
};

export default meta;
