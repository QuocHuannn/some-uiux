import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "filter-chips",
  title: "Filter Chips",
  description: "A filter bar that only edits a value: a chip per field, a multi-select menu behind each, and nothing filtered for you. Keep the value in the URL, a store or on the server.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Issue and task lists",
    "Filters kept in the URL",
    "Filters saved on the server",
    "Any list that is not a DataTable"
  ],
  examples: [
    {
      title: "Filters",
      controls: [
        "Collapsed",
        "Off On"
      ],
      registry: [
        "filter-chips"
      ],
    },
    {
      title: "Collapsed into one menu",
      controls: [],
      registry: [
        "filter-chips"
      ],
    }
  ],
  registry: [
    "filter-chips"
  ],
  props: [
    {
      rows: [
        {
          name: "fields",
          type: "FilterField[]",
          description: "{ id, label, icon?, options, multiple?, plural? }. Options are { value, label, icon?, avatar?, keywords? }; avatar is a photo URL or your own node."
        },
        {
          name: "value",
          type: "FilterValue | FilterQuery",
          description: "A record (field id to the chosen option values, read as \"is any of\", match all) or a query { match: \"all\" | \"any\", conditions: [{ field, op, values?, from?, to?, n?, unit? }] }. The kind you pass is the kind onChange returns, unless an operator needs the query. Unknown ids and values are ignored."
        },
        {
          name: "onChange",
          type: "(next: V) => void",
          description: "Called with the whole new value, in the kind you passed. Empty fields and unfinished conditions are removed from it."
        },
        {
          name: "collapsed",
          type: "boolean | \"auto\"",
          default: "\"auto\"",
          description: "true folds the empty fields into one + Filter menu; false always shows a ghost chip per field. auto folds below 520px or with more than five empty fields."
        },
        {
          name: "searchFrom",
          type: "number",
          default: "8",
          description: "A menu with more options than this gets a search box."
        },
        {
          name: "addLabel",
          type: "string",
          default: "\"Filter\"",
          description: "The label of the + button when folded."
        },
        {
          name: "multiple (field)",
          type: "boolean",
          default: "true",
          description: "false picks one value and closes the menu."
        },
        {
          name: "plural (field)",
          type: "string",
          default: "\"selected\"",
          description: "What two or more values are called on the chip: \"2 people\"."
        },
        {
          name: "type (field)",
          type: "\"enum\" | \"multi\" | \"ordinal\" | \"date\" | \"number\" | \"boolean\"",
          default: "\"enum\"",
          description: "Picks the operators the chip offers: is any of / none of (enum), has any / all / none (multi), at least / at most (ordinal, number), before / after / between / in the last (date), is (boolean). ops limits the list; nullable adds is empty / is not empty."
        },
        {
          name: "matchToggle",
          type: "boolean",
          default: "true",
          description: "Shows the match all / match any switch once two conditions are set."
        },
        {
          name: "matchesFilter / printFilter / parseFilter",
          type: "functions",
          description: "matchesFilter(query, fields, get) tests a row against a query; printFilter and parseFilter turn a query into a short text and back; readFilterParams / writeFilterParams keep it in the URL."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Chips are in the tab order. Enter or Space opens a menu; arrows, Home, End, typeahead move; Space or Enter toggles; Esc closes. Backspace or Delete on a chip clears it."
        },
        {
          name: "Motion",
          type: "-",
          description: "A chip fades in over 120ms. Menus use the kit's fade. Nothing animates layout."
        }
      ]
    }
  ],
  handles: [
    "Edits one plain object, field id to the chosen values, and never touches your rows: filter on the client, in the URL or on the server.",
    "Shows an empty field as a ghost + chip and an active one as Field is Value with a clear button, in the same place, so nothing jumps.",
    "Opens a multi-select menu per field with search once there are more than eight options, avatars for people and arrows, Home, End and typeahead.",
    "Folds the ghosts into one + Filter menu when the bar is narrow or you ask for it, and shows Clear all from two active chips.",
    "Ignores values the options no longer know, so a stale link cannot show a chip you cannot clear.",
    "Keeps every chip in the tab order, clears one with Backspace or Delete, and names each chip in full for screen readers."
  ],
  states: [
    {
      state: "Chip appears",
      moves: "Fades in; the row does not move",
      timing: "120ms, ease-out"
    },
    {
      state: "Menu opens",
      moves: "The kit's floating fade",
      timing: "180ms, ease-out"
    },
    {
      state: "Row hover and focus",
      moves: "Background fades in",
      timing: "120ms, ease-out"
    },
    {
      state: "Reduced motion",
      moves: "Nothing fades",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "data-table",
      title: "Data table",
      note: "Has its own filter bar tied to its rows; use Filter Chips when the filtering lives elsewhere."
    },
    {
      slug: "menu",
      title: "Menu",
      note: "The \"+ Filter\" list of fields."
    },
    {
      slug: "popover",
      title: "Popover",
      note: "Holds each field's menu."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Photos in the menu and stacked on the chip."
    }
  ],
  notes: [],
  whenToUse: [
    "Filters for a list of issues, tasks or records that live in the URL or on the server.",
    "A filter bar next to a list you render and filter yourself."
  ],
  whenNotToUse: [
    "Filters tied to the rows of a table, with counts per value: use [Data Table](/docs/data-table).",
    "Picking one value for a form field: use [Combobox](/docs/combobox).",
    "Two or three always-on toggles: use [Segmented Control](/docs/segmented-control)."
  ]
};

export default meta;
