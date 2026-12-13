import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "keyboard-shortcuts",
  title: "Keyboard Shortcuts",
  description: "A shortcuts sheet you open with ? that lists grouped shortcuts with a filter, and a hook for single keys, ⌘/Ctrl combos and G-then-key chords. Keys show as ⌘ on a Mac and Ctrl elsewhere, a waiting chord shows a hint, and nothing fires while you type in a field.",
  section: "Components",
  category: "Overlays",
  usedFor: ["A ? cheat sheet of an app's shortcuts", "G then I style navigation between pages", "⌘Enter to save from inside a text field", "Shortcut hints next to menu items and buttons"],
  examples: [
    { title: "Keyboard Shortcuts", controls: [], registry: ["keyboard-shortcuts"] },
    { title: "G-then-key navigation", controls: [], registry: ["keyboard-shortcuts"] },
    { title: "Custom groups", controls: ["Filter field", "On Off"], registry: ["keyboard-shortcuts"] },
  ],
  registry: ["keyboard-shortcuts"],
  props: [
    {
      title: "KeyboardShortcuts",
      rows: [
        { name: "groups", type: "ShortcutGroup[]", description: "{ title, shortcuts: { keys, description }[] }[]. Build them by hand or with groupsFromShortcuts(shortcuts)." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "closed", description: "Leave out `open` and the sheet manages itself; pass it to open the sheet from a button too." },
        { name: "hotkey", type: "string | false", default: "\"?\"", description: "Opens the sheet from anywhere on the page, never while typing. false turns it off." },
        { name: "title / description", type: "ReactNode", default: "\"Keyboard shortcuts\"", description: "The dialog heading and a line under it." },
        { name: "filter", type: "boolean", default: "true", description: "A field that narrows the list by description, group or key name (\"ctrl\", \"shift\")." },
      ],
    },
    {
      title: "useShortcuts(shortcuts, options)",
      rows: [
        { name: "keys", type: "string", description: "\"?\", \"mod+k\" (⌘K on a Mac, Ctrl+K elsewhere), \"shift+d\", \"g i\" (G, then I). Modifiers: mod, ctrl, meta, alt, shift. Write Space as \"space\" and + as \"plus\"." },
        { name: "handler", type: "(event) => void", description: "Runs on the key. The key's default action is prevented." },
        { name: "description / group", type: "string", description: "Shown in the chord hint and, through groupsFromShortcuts, in the sheet." },
        { name: "enabled / repeat", type: "boolean", default: "true / false", description: "Turn one shortcut off, or let it fire again while the key is held." },
        { name: "inFields", type: "boolean", default: "false", description: "Also fire inside a text field. Only for combos with ⌘/Ctrl, Alt or Meta, such as ⌘Enter to save; a plain key never fires in a field." },
        { name: "options.chordTimeout", type: "number", default: "1000", description: "How long a chord waits for its next key, in ms." },
        { name: "options.scope", type: "RefObject<HTMLElement>", default: "the document", description: "Listen inside one element only. Document-wide shortcuts pause while a modal dialog is open." },
        { name: "returns", type: "{ pending: PendingChord | null }", description: "The chord that is waiting for its next key; pass it to ShortcutHint." },
      ],
    },
    {
      title: "ShortcutKeys and ShortcutHint",
      rows: [
        { name: "ShortcutKeys keys size", type: "string, \"sm\" | \"md\"", description: "Draws a shortcut as Kbd keys in the platform's symbols, \"then\" between chord steps, and reads it out in words (\"Command K\")." },
        { name: "ShortcutHint pending", type: "PendingChord | null", description: "While a chord waits, shows the key typed and the keys that would finish it with their descriptions. A polite live region." },
      ],
    },
  ],
  handles: [
    "Never fires while you type: text inputs, textareas, selects, contenteditable, ARIA textboxes and comboboxes, and anything inside data-shortcuts-ignore. Checkboxes and buttons do not count as typing.",
    "Ignores keys pressed during IME composition, keys another handler already handled, and combos with a modifier the shortcut did not name: Ctrl+G does not trigger G.",
    "Matches ? and / by the character, whatever Shift the layout needs, and letters by their physical key when the layout types another script there.",
    "Lets a chord win over a single key that starts the same way, waits about a second for the next key, and cancels on Escape, on any other key or when the window loses focus.",
    "Shows ⌘, ⌥, ⇧ and ⌃ on a Mac and Ctrl, Alt and Shift elsewhere, after hydration so the server markup matches.",
    "Pauses page-wide shortcuts while any modal dialog is open, so G then S does not navigate behind the sheet.",
    "Remembers what opened the sheet and gives focus back to it on close. The filter field takes focus on desktop; on touch screens the keyboard stays down.",
  ],
  states: [
    { state: "Sheet opens", moves: "Fades in from 4px below; a bottom sheet slides up on phones", timing: "base, ease out" },
    { state: "Sheet closes", moves: "Fades back out", timing: "fast" },
    { state: "Chord waiting", moves: "The hint fades in with a 4px rise and leaves after the timeout", timing: "fast; 1000ms wait" },
    { state: "Filter has no match", moves: "Shows \"No shortcuts match\" with the query", timing: "instant" },
    { state: "Reduced motion", moves: "Sheet and hint appear and leave without moving", timing: "0ms" },
  ],
  worksWith: [
    { slug: "command-menu", title: "Command Menu", note: "List the menu's own ⌘K in the sheet, and show each command's keys with ShortcutKeys." },
    { slug: "kbd", title: "Kbd", note: "The keys in the sheet and the hint are Kbd." },
    { slug: "tooltip", title: "Tooltip", note: "Put ShortcutKeys in a button's tooltip so people learn the keys where they click." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "? opens the sheet with focus in the filter field. Tab moves to the close button and the list, which scrolls with the arrow keys. Escape closes the sheet and focus returns to the button or element that opened it.",
        "A chord such as G then I has to be finished within a second. Escape cancels it, and any other key cancels it and is handled as a fresh press.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Each shortcut is read in words, \"Command K\" or \"G then I\", while the key symbols are hidden from screen readers. Each group is a labelled section with a description list. The filter announces how many shortcuts match, and the chord hint is a polite live region.",
        "Single-key shortcuts can surprise people who use speech input. Keep them out of text fields (the hook does), list them all in the sheet, and offer the same actions through buttons or menus.",
      ],
    },
  ],
  whenToUse: ["An app with more than a handful of shortcuts that people should be able to look up.", "Fast navigation between a few top-level pages for keyboard users."],
  whenNotToUse: [
    "Finding and running any command by name: use [Command Menu](/docs/command-menu).",
    "Showing one key next to one control: use [Kbd](/docs/kbd).",
  ],
};

export default meta;
