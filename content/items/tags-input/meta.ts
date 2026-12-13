import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tags-input",
  title: "Tags Input",
  description: "Type a word and press Enter or a comma to make it a tag; paste a list, walk the tags with the arrow keys, remove with Backspace.",
  section: "Components",
  category: "Forms",
  usedFor: ["Topics or keywords for an agent", "Allowed domains or emails", "Labels on a run or a document", "Recipients by free text"],
  examples: [{ title: "Tags Input", controls: [], registry: ["tags-input"] }],
  registry: ["tags-input"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string[]", default: "[]", description: "The tags." },
        { name: "delimiters", type: "string[]", default: "[\"Enter\", \",\"]", description: "Keys and characters that add the typed text. Single characters also split a paste." },
        { name: "max", type: "number", description: "Most tags; past it, adds are refused with \"Up to N tags\"." },
        { name: "validate", type: "(tag, tags) => string | null", description: "A message refuses the tag and shows under the field." },
        { name: "allowDuplicates", type: "boolean", default: "false", description: "Duplicates compare case-insensitively and are refused by default." },
        { name: "onReject", type: "(tag, \"duplicate\" | \"max\" | \"invalid\") => void", description: "A tag was refused, and why." },
        { name: "addOnBlur", type: "boolean", default: "true", description: "Leaving the field adds what was typed." },
        { name: "clearable", type: "boolean", default: "false", description: "A clear-all button once there are tags." },
        { name: "placeholder", type: "string", default: "\"Add a tag\"", description: "Shown while there are no tags." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "28 or 32px minimum height; the field grows as tags wrap." },
        { name: "invalid / disabled / readOnly", type: "boolean", default: "false", description: "Red ring; dimmed; tags without the field or × buttons." },
        { name: "aria-label / aria-labelledby", type: "string", default: "\"Tags\"", description: "Names the group, the tag list and the field (\"Add to Topics\")." },
        { name: "id / name", type: "string", description: "id of the text field; one hidden input per tag for a form." }
      ]
    }
  ],
  handles: [
    "Adds the typed text on Enter, a delimiter or blur; an empty Enter still submits the surrounding form.",
    "Splits a pasted list on the delimiters and new lines and adds each part, reporting the first one it refused.",
    "Keeps the text field the only Tab stop: Backspace in an empty field or ArrowLeft at its start moves to the last tag; arrows, Home and End walk the tags; Backspace or Delete removes the focused tag and focus moves on; Escape returns to the field.",
    "Refuses duplicates, tags over max and tags validate rejects, with the message under the field and announced.",
    "Announces every add and removal in a polite live region.",
    "Fades new tags in; tags present on first render paint in place."
  ],
  states: [
    { state: "First render", moves: "Nothing. The tags paint in place", timing: "none" },
    { state: "Add", moves: "The new tag fades and scales in from 90%", timing: "180ms, ease out" },
    { state: "Refused", moves: "The ring turns red and the message appears under the field", timing: "180ms, ease out" },
    { state: "Remove", moves: "The tag leaves at once and focus moves to its neighbour", timing: "none" },
    { state: "Reduced motion", moves: "Tags appear without the fade", timing: "none" }
  ],
  worksWith: [
    { slug: "tag", title: "Tag", note: "Used by it: each tag is a small Tag with its × button." },
    { slug: "combobox", title: "Combobox", note: "Alternative: its tags mode when tags come from a fixed list." },
    { slug: "filter-chips", title: "Filter chips", note: "Alternative: chips that filter a list rather than collect values." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The frame is a group; the tags are a list of focusable list items (roving tabindex, aria-keyshortcuts Backspace Delete) and the field is named \"Add to <label>\". The × buttons are mouse-only (tabindex -1) since Backspace and Delete remove the focused tag. Refusal messages are tied to the field with aria-describedby and aria-invalid; adds and removals are announced politely."
      ]
    }
  ],
  whenToUse: ["Free-text values people collect a few of: keywords, domains, labels."],
  whenNotToUse: ["Values from a known list: use the [Combobox](/docs/combobox) tags mode.", "One value: use an [Input](/docs/input)."]
};

export default meta;
