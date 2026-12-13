import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "selection-toolbar",
  title: "Selection Toolbar",
  description: "Select text and a toolbar floats above it with actions for that text: ask AI, explain, shorten, quote, copy. Mouse, touch and keyboard selections all open it.",
  section: "Components",
  category: "Overlays",
  usedFor: ["Ask an assistant about a passage", "Quote part of an answer back into the chat", "Explain, translate or shorten text in docs", "Comment on or highlight a sentence"],
  examples: [{ title: "Selection Toolbar", controls: [], registry: ["selection-toolbar"] }],
  registry: ["selection-toolbar"],
  props: [
    {
      rows: [
        { name: "container", type: "RefObject<HTMLElement>", description: "Only selections inside it open the toolbar. Default anywhere on the page." },
        { name: "children", type: "ReactNode | ({ text, range, close }) => ReactNode", description: "The toolbar content: SelectionToolbarButton and SelectionToolbarSeparator, or a prompt field." },
        { name: "label", type: "string", default: "\"Selection actions\"", description: "Names the toolbar." },
        { name: "minLength", type: "number", default: "1", description: "Shortest trimmed selection that opens it." },
        { name: "side", type: "\"top\" | \"bottom\"", default: "\"top\"", description: "Preferred side; it flips when there is no room." },
        { name: "onOpenChange", type: "(open: boolean) => void", description: "Opened or closed." },
        { name: "onSelectionChange", type: "(text: string) => void", description: "Every new selection that opens or moves it, and \"\" when it closes." },
        { name: "disabled", type: "boolean", default: "false", description: "Stop watching selections." }
      ]
    },
    {
      title: "SelectionToolbarButton",
      rows: [
        { name: "label", type: "string", description: "The button text, or its accessible name with showLabel={false}." },
        { name: "icon", type: "ReactNode", description: "Leading icon." },
        { name: "showLabel", type: "boolean", default: "true", description: "false shows the icon alone (with a title)." },
        { name: "onSelect", type: "(text, api) => void | boolean", description: "Runs with the selected text; return true to keep the toolbar open (to show a prompt field)." },
        { name: "disabled", type: "boolean", description: "Dimmed and skipped by the arrow keys." }
      ]
    }
  ],
  handles: [
    "Opens on pointer up and on keyboard selections (Shift with arrows, Home, End, Page keys, select all) inside the container; ignores selections in text fields and in the toolbar itself.",
    "Sits centred above the first line of the selection, below the last when there is no room above, and follows scroll, resize and its own size changes.",
    "Keeps the selection when a button is pressed, and keeps the words painted (CSS Custom Highlight API) while focus is in a prompt field inside the toolbar.",
    "Tab from the page moves into it; ArrowLeft, ArrowRight, Home and End move between its buttons (one Tab stop, RTL aware).",
    "Escape closes it, puts the selection back and returns focus; a collapsed selection or a press outside closes it.",
    "Announces once, for a keyboard selection, that actions are available and how to reach them."
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Text selected", moves: "The toolbar fades in above it", timing: "120ms, ease out" },
    { state: "New selection", moves: "It moves to the new words", timing: "none" },
    { state: "Content swaps (prompt field)", moves: "It re-centres on its new width", timing: "none" },
    { state: "Closed", moves: "Fades out", timing: "80ms" },
    { state: "Reduced motion", moves: "Appears and disappears at once", timing: "none" }
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat composer", note: "Pairs with it: quote the selection into the next message." },
    { slug: "context-menu", title: "Context menu", note: "Alternative: actions on right-click rather than on selection." },
    { slug: "action-bar", title: "Action bar", note: "Alternative: actions on selected rows, not text." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The panel is role=\"toolbar\" with your label and aria-orientation=\"horizontal\", with a roving tabindex. Keyboard users select text as usual, hear that actions are available, and press Tab to reach them; Escape brings them back to the text with the same words selected. Icon-only buttons keep their label as the accessible name."
      ]
    }
  ],
  whenToUse: ["Reading surfaces where people act on a phrase: answers, docs, transcripts, articles."],
  whenNotToUse: ["Rich-text editors that already own selection formatting: put the actions in the editor's toolbar.", "Text fields: the toolbar ignores them on purpose; offer the action next to the field."]
};

export default meta;
