import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "autocomplete",
  title: "Autocomplete",
  description: "A text field that suggests as you type. The text is the value and the list only helps: matches in bold, groups, a result limit, inline completion of the rest of the word, and loading, error and empty rows for a remote search.",
  section: "Components",
  category: "Forms",
  usedFor: ["Searching docs, commands or past prompts", "Typing a model or a resource id with completion", "Finding a person or a team through a remote search", "Any field with likely answers that must still accept new ones"],
  examples: [{ title: "Autocomplete", controls: [], registry: ["autocomplete"] }],
  registry: ["autocomplete"],
  props: [
    {
      rows: [
        { name: "options", type: "(AutocompleteOption | string)[]", description: "Suggestions: value, label, description, group, icon, keywords, disabled. A string is { value }." },
        { name: "value / defaultValue / onValueChange", type: "string", default: "\"\"", description: "The text in the field, typed or picked." },
        { name: "onSelect", type: "(option) => void", description: "A suggestion was picked; the field already holds its value." },
        { name: "filter", type: "\"contains\" | \"startsWith\" | (option, query) => boolean | false", default: "\"contains\"", description: "How options match, ignoring case and accents. false shows them as given, for results from a server." },
        { name: "mode", type: "\"list\" | \"both\"", default: "\"list\"", description: "\"both\" also fills in the rest of the first match, selected, and the arrow keys put the highlighted suggestion in the field." },
        { name: "autoHighlight", type: "boolean", default: "false", description: "Highlight the first match as you type, so Enter takes it." },
        { name: "openOnFocus", type: "boolean", default: "false", description: "Open the list on focus, before any typing." },
        { name: "limit", type: "number", description: "Show at most this many, with \"6 of 12 · keep typing to narrow\" under them." },
        { name: "loading / error", type: "boolean / ReactNode", description: "A spinner in the field and a Searching… row; an error row in the list. Both are announced." },
        { name: "emptyText", type: "ReactNode | null", default: "\"No suggestions\"", description: "Shown when typed text matches nothing; null keeps the list closed." },
        { name: "highlightMatch", type: "boolean", default: "true", description: "Bold the matched part of each suggestion." },
        { name: "clearable", type: "boolean", default: "false", description: "A clear button once there is text." },
        { name: "icon / placeholder / size", type: "ReactNode / string / \"sm\" | \"md\" | \"lg\"", default: "size \"md\"", description: "As on Input." },
        { name: "disabled / readOnly / invalid", type: "boolean", default: "false", description: "As on Input; the list never opens when disabled or read-only." },
        { name: "id / name / aria-*", type: "string", description: "Forwarded to the input." }
      ]
    }
  ],
  handles: [
    "Keeps whatever is typed as the value; Enter with nothing highlighted submits the form as usual (in \"both\" mode, Enter on a pending completion keeps it instead).",
    "Arrow Down and Up open the list and move through it, skipping disabled rows; past either end the highlight leaves the list. Alt+Arrow Down opens without highlighting.",
    "Enter or a click puts the highlighted suggestion in the field and closes the list; focus stays in the field throughout.",
    "In \"both\" mode, typing fills in the rest of the first suggestion that starts with the text, selected: typing on replaces it, Backspace removes it, Tab or Enter keeps it. Arrowing shows each suggestion in the field and Escape restores what was typed.",
    "Escape closes the list; a second Escape clears the field.",
    "While an input method (CJK, Vietnamese Telex) is composing, Enter, Escape and the arrows belong to it, and inline completion waits until the composition ends.",
    "Bolds the matched part, groups rows under headers, and with limit shows how many more there are.",
    "Shows a spinner and a Searching… row while loading, an error row, or the empty text, and announces the result count politely."
  ],
  states: [
    { state: "Closed", moves: "A plain field", timing: "none" },
    { state: "Suggesting", moves: "The list fades in under the field; the highlight follows the pointer and the keys", timing: "120ms, ease out" },
    { state: "Inline completion", moves: "The rest of the word appears selected after the caret", timing: "none" },
    { state: "Loading", moves: "Spinner in the field and a Searching… row", timing: "spins until done" },
    { state: "Error / empty", moves: "A red message row / a muted empty row", timing: "none" },
    { state: "Reduced motion", moves: "The list appears without the fade; the spinner stays still", timing: "none" }
  ],
  worksWith: [
    { slug: "combobox", title: "Combobox", note: "Alternative: when the value must be one of the options." },
    { slug: "input", title: "Input", note: "Used by it: the same field, sizes and icon." },
    { slug: "command-menu", title: "Command Menu", note: "Alternative: a full-screen search over commands." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The input is a combobox with aria-autocomplete list (or both), aria-expanded and aria-activedescendant on the highlighted option, so focus never leaves it. The list is a listbox named after the field, with group headers wired by aria-labelledby. Result counts, Searching… and errors go to a polite live region; the field carries aria-busy while loading."
      ]
    }
  ],
  whenToUse: ["Free text that is often one of a set of likely answers."],
  whenNotToUse: ["The value must come from the list: use a [Combobox](/docs/combobox).", "Mentions inside longer text: use a [Mention Input](/docs/mention-input)."]
};

export default meta;
