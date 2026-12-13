import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mention-input",
  title: "Mention Input",
  description: "A text area that suggests people, channels or anything else after @ or #, inserts the pick, tints mentions and removes each one whole.",
  section: "Components",
  category: "Forms",
  usedFor: ["Comments that notify teammates", "Hand a task to an agent by name", "Reference a channel or a document", "Prompt boxes with @-context"],
  examples: [{ title: "Mention Input", controls: [], registry: ["mention-input"] }],
  registry: ["mention-input"],
  props: [
    {
      rows: [
        { name: "triggers", type: "MentionTrigger[]", description: "{ char, options, label?, emptyText?, shape? } per trigger character. options is a list (filtered for you) or (query) => options." },
        { name: "value / defaultValue", type: "string", default: "\"\"", description: "The text." },
        { name: "onValueChange", type: "(text, mentions) => void", description: "The text and every mention in it: { char, value, label, start, end }." },
        { name: "MentionOption", type: "{ value, label, description?, avatar?, disabled? }", description: "label is inserted after the trigger; avatar is an image URL or any element (initials otherwise)." },
        { name: "placeholder", type: "string", description: "Shown while empty." },
        { name: "minRows / maxRows", type: "number", default: "3 / 8", description: "Rows before it grows, and before it scrolls." },
        { name: "invalid / disabled", type: "boolean", default: "false", description: "Red ring; not editable." },
        { name: "id / name", type: "string", description: "id of the textarea (for a label); form name." },
        { name: "aria-label / aria-labelledby / aria-describedby", type: "string", description: "Names and describes the field." }
      ]
    }
  ],
  handles: [
    "Opens the list as you type a trigger character at the start of a word, anchored at that character, and filters it by the word typed after it (label words and ids). Moving the caret alone never opens it.",
    "Moves through suggestions with ArrowDown and ArrowUp (wrapping), inserts with Enter, Tab or a click, and adds one space after.",
    "Closes on Escape until the caret leaves that word, and when the field loses focus.",
    "Tints every mention from the lists, and every one inserted from a function-backed trigger, on a layer behind the text that wraps and scrolls with it.",
    "Removes a whole mention with one Backspace right after it.",
    "Grows with the text between minRows and maxRows, then scrolls."
  ],
  states: [
    { state: "First render", moves: "Nothing. Known mentions paint tinted", timing: "none" },
    { state: "Trigger typed", moves: "The suggestion list fades in under the character", timing: "120ms, ease out" },
    { state: "Highlight", moves: "The highlight jumps to the active suggestion", timing: "none, at once" },
    { state: "Insert", moves: "The list closes and the new mention is tinted", timing: "none, at once" },
    { state: "Reduced motion", moves: "The list appears and leaves without a fade", timing: "none" }
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat composer", note: "Pairs with it: the same growing field in a message composer." },
    { slug: "combobox", title: "Combobox", note: "Alternative: pick one value from a list without free text." },
    { slug: "avatar", title: "Avatar", note: "Used by it: initials or photos in the suggestion rows." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The textarea follows the combobox pattern: role combobox, aria-autocomplete list, aria-expanded and aria-controls while the listbox is open, and the highlighted option in aria-activedescendant, so focus never leaves the text. The number of suggestions (or the empty text) is announced politely. Mentions are plain text in the value, so a screen reader reads them as written; the tint is decoration."
      ]
    }
  ],
  whenToUse: ["Comments, notes and prompts where people refer to teammates, agents, channels or documents."],
  whenNotToUse: ["Picking recipients without other text: use the [Combobox](/docs/combobox) tags mode or a [Tags Input](/docs/tags-input)."]
};

export default meta;
