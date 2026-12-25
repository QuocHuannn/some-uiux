import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "command-menu",
  title: "Command Menu",
  description: "A ⌘K palette: fuzzy search with highlighted matches, groups and shortcuts, nested pages, recent picks and async results - every step by keyboard. With an ask handler, Tab turns the search into a question and the answer streams in place, with its sources and what to do next.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Jump to a run",
    "Switch model",
    "Quick actions",
    "Search tickets",
    "Ask the handbook"
  ],
  examples: [
    {
      title: "Command Menu",
      controls: [],
      registry: [
        "command-menu"
      ],
    },
    {
      title: "Ask and answer",
      controls: [],
      registry: [
        "command-menu"
      ],
    }
  ],
  registry: [
    "command-menu"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "CommandItem[]",
          description: "{ id, label, description?, badge?, meta?, icon?, shortcut?: string[], keywords?, group?, disabled?, page?, onSelect?, keepOpen? }. label is fuzzy-matched and the hit characters are highlighted; keywords match as substrings. badge sits right after the label (e.g. a Pro mark); meta is quiet text on the right (e.g. where a page lives)."
        },
        {
          name: "search",
          type: "(items, query) => CommandItem[]",
          default: "fuzzy match",
          description: "Your own ranking for the root items, such as an index that knows synonyms: return the matches best first. Their order is kept; the label still highlights where it fuzzy-matches."
        },
        {
          name: "pages",
          type: "CommandPage[]",
          default: "[]",
          description: "{ id, title, placeholder?, items?, load?, groups? }. An item with page drills in (Enter); Backspace on an empty search, or Escape, goes back. The page title shows as a crumb in the field."
        },
        {
          name: "load / loadGroup / debounce",
          type: "(query, signal) => Promise<CommandItem[]> / string / ms",
          default: "- / \"Results\" / 150",
          description: "Async results while typing (root), or for a page's whole list. Stale requests are aborted; a spinner and skeleton rows show while loading."
        },
        {
          name: "actions",
          type: "CommandAction[]",
          default: "[]",
          description: "Key combinations on the highlighted item (copy an install command, open in a new tab…), hinted in the footer from 768px. Text a run returns is announced in the footer's live region; yieldToSelection leaves ⌘C to a text selection in the field."
        },
        {
          name: "ask",
          type: "{ onAsk, questions?, label? }",
          description: "Turns on the ask mode. onAsk(question, { signal, write, cite }) streams text with write, adds sources with cite (it returns the number to write as [n]) and resolves with { steps } or nothing; a rejection shows its message and a Try again row. questions are offered while the search is empty; label is the verb (\"Ask\")."
        },
        {
          name: "CommandAskStep",
          type: "{ id, label, description?, icon?, run(signal), closes? }",
          description: "A next step under the answer. Text run resolves to replaces the label, a rejection shows under it and Enter runs it again; closes shuts the menu after it."
        },
        {
          name: "footer / initialQuery",
          type: "ReactNode / string",
          default: "- / \"\"",
          description: "Extra content in the footer (e.g. a legend), and the search the menu opens with (read on open)."
        },
        {
          name: "groups",
          type: "string[]",
          default: "first-seen",
          description: "Group order with an empty search. While typing, the best matches lead."
        },
        {
          name: "recents / onRecentsChange / maxRecents",
          type: "string[] / fn / number",
          default: "kept inside / - / 5",
          description: "Picked ids, shown first as Recent while the search is empty. 0 turns it off."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "boolean",
          default: "false",
          description: "Native modal <dialog>: focus trap, top layer, Escape. A backdrop click closes."
        },
        {
          name: "hotkey",
          type: "string | false",
          default: "\"mod+k\"",
          description: "Toggles the menu from anywhere: ⌘K on macOS, Ctrl+K elsewhere. Any combo like \"mod+shift+p\"."
        },
        {
          name: "onSelect / empty / placeholder",
          type: "fn / (query, { setQuery, ask }) => ReactNode / string",
          description: "onSelect runs after the item's own; empty replaces “No results for …”, setQuery lets it offer other searches and ask sends the query to the ask mode."
        },
        {
          name: "CommandMenuTrigger",
          type: "{ onClick, label?, hotkey? }",
          description: "The usual search-looking button with the shortcut shown as Kbd (aria-keyshortcuts)."
        },
        {
          name: "motion",
          type: "CSS only",
          description: "The panel scales from 0.98 and fades in, then out on close (a real exit); the backdrop fades with it; the list height follows the result count; one highlight glides between rows; the first rows rise in on open. Reduced motion keeps opacity only."
        },
        {
          name: "a11y",
          type: "combobox + listbox",
          description: "The field is role=combobox with aria-activedescendant; rows are options in labelled groups (aria-disabled, aria-selected). ↑ ↓ wrap and skip disabled rows; the result count is announced."
        }
      ]
    }
  ],
  handles: [
    "Opens on Cmd+K or Ctrl+K through hotkey, shows the keys on the trigger with Kbd, and lets you turn the shortcut off with false.",
    "Matches fuzzily, ranks the best first and highlights the matched characters; extra words in keywords also match.",
    "Groups items by group in the order you give, puts Recent first while the search is empty, and keeps maxRecents of the last picks.",
    "Opens nested pages with Enter on an item that has page, and goes back with Backspace on an empty search or Escape; the page title shows as a crumb in the field.",
    "Runs load for results that depend on the query, debounced by debounce, aborting the previous request and showing a Spinner while it waits.",
    "Asks with Tab, or from the last row when nothing matches: the answer streams in a panel of fixed height with numbered sources, and its next steps run as rows. Escape stops it and brings the search back as it was.",
    "Moves with ArrowUp, ArrowDown, Home and End over enabled rows only, runs onSelect on Enter, and closes unless the item sets keepOpen."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The menu is closed until the hotkey or open",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The panel and backdrop fade in; they fade out a little quicker",
      timing: "120ms, opacity only"
    },
    {
      state: "Typing",
      moves: "The list is re-ranked at once, with no stagger",
      timing: "none, at once"
    },
    {
      state: "Active row moves",
      moves: "The highlight sits on the new row with no glide",
      timing: "none"
    },
    {
      state: "Loading with no rows",
      moves: "Three placeholder rows pulse until results arrive",
      timing: "none"
    },
    {
      state: "Asking",
      moves: "A spinner line, then the text as it arrives with a caret at its end",
      timing: "as fast as you write it"
    },
    {
      state: "Step running, done or failed",
      moves: "Its icon turns into a spinner, then a check with the result, or the reason under the label",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The fade is instant",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "kbd",
      title: "Kbd",
      note: "Installed with it. Shortcuts on rows and the hotkey on the trigger render as Kbd."
    },
    {
      slug: "spinner",
      title: "Spinner",
      note: "Installed with it. It shows beside the search field while an async load runs."
    },
    {
      slug: "ai-answer",
      title: "AI Answer",
      note: "Installed with it. The ask mode reads the same answer text and sources; use it for the full answer on a page."
    },
    {
      slug: "dialog",
      title: "Dialog",
      note: "Pairs with it: both sit on the native dialog element, so only one modal layer is open at a time."
    }
  ],
  notes: [],
  whenToUse: [
    "A ⌘K palette for jumping and running commands across the app, all by keyboard.",
    "Quick questions about the product or its data, answered where people already search."
  ],
  whenNotToUse: [
    "A few actions on one item: use [Menu](/docs/menu).",
    "A conversation with follow-ups that build on each other: use a chat, such as [Screen Chat](/docs/screen-chat)."
  ]
};

export default meta;
