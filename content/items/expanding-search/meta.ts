import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "expanding-search",
  title: "Expanding Search",
  description: "A search that waits as an icon button in a header or toolbar. It morphs into a field, results unfold under it grouped and highlighted, arrow keys move through them, and Escape, a choice or leaving it empty folds it back into the icon.",
  section: "Components",
  category: "Navigation",
  usedFor: ["Search in an app header that has little room", "Find a file in a toolbar", "Jump to an agent, a doc or a run", "Recent searches before anything is typed"],
  examples: [
    { title: "Expanding Search", controls: ["Anchor", "End Center Start"], registry: ["expanding-search"] },
    { title: "In a toolbar", controls: ["State", "Default Disabled"], registry: ["expanding-search", "button"] },
  ],
  registry: ["expanding-search"],
  props: [
    {
      rows: [
        { name: "label", type: "string", description: "Names the button, the field and the results, e.g. \"Search projects and docs\". Required." },
        { name: "items", type: "{ id, title, meta?, group?, icon?, keywords? }[]", description: "What can be found. Results gather under `group` headings in the order groups first appear. Required." },
        { name: "suggestions / suggestionsLabel", type: "item[] / string", default: '[] / "Recent"', description: "Shown before anything is typed." },
        { name: "onSelect", type: "(item) => void", description: "A result was chosen with Enter or a click. The search folds back first." },
        { name: "onExpandedChange", type: "(expanded) => void", description: "The field opened or folded back, e.g. to hide a title it grows over." },
        { name: "expandedWidth", type: "number", default: "360", description: "The widest the field grows, never past its container." },
        { name: "maxResults", type: "number", default: "6", description: "Most results shown." },
        { name: "anchor", type: '"start" | "center" | "end"', default: '"end"', description: "The edge the button sits on; the field grows away from it, or to both sides from the middle." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "32 or 36px high (taller on touch screens), to line up with a Button of the same height." },
        { name: "placeholder / emptyHint", type: "string", description: "Text in the empty field (default: the label), and a tip under No results." },
        { name: "disabled / className", type: "-", description: "Dimmed and inert; classes for the lane the field grows in." },
      ],
    },
  ],
  handles: [
    "Ranking: a title that starts with the query, then a word that does, then a match inside a word, then the meta line and keywords",
    "The matched part of each title in ink and medium weight",
    "No results: the query quoted, wrapped anywhere so a long word never overflows, with a tip",
    "Focus moves into the field in the same click, so a phone's keyboard opens",
    "Leaving with an empty field folds it back; leaving with a query keeps it open; switching windows keeps everything",
    "Escape folds it back without closing an enclosing dialog and returns focus to the button",
    "A container narrower than expandedWidth: the field and the panel stop at its edge, and follow a resize at once",
    "16px text on phones, so iOS does not zoom in on focus",
  ],
  states: [
    { state: "Hover / press (closed)", moves: "A muted fill; a press scales the circle to 96%", timing: "120ms, ease out" },
    { state: "Open", moves: "The circle grows into the field while its corners ease from round to the field radius; the placeholder fades in once it moves", timing: "glide spring, 75ms delay" },
    { state: "Results", moves: "The panel fades in under the field; its height glides as the count changes; a new view crossfades", timing: "120ms / glide" },
    { state: "Active row", moves: "A soft fill under the row the keys or the pointer are on", timing: "none, at once" },
    { state: "Fold back", moves: "The placeholder leaves first, then the field shrinks to the circle", timing: "80ms, glide spring" },
    { state: "Reduced motion", moves: "Width, corners, fades and height change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "command-menu", title: "Command menu", note: "For a full-screen ⌘K launcher with actions as well as results." },
    { slug: "search-results", title: "Search results", note: "A full results page behind Enter when the list is not enough." },
    { slug: "keyboard-shortcuts", title: "Keyboard Shortcuts", note: "Open the search with / from anywhere." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Tab reaches the button; Enter or Space opens the field. Up and Down move through results and wrap at the ends, Enter opens the active one, Escape folds the search back and returns to the button.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a combobox with aria-expanded, aria-controls and aria-activedescendant on the results listbox, so focus stays in the field while screen readers follow the active row. The number of results, or No results, is announced in a polite live region. While closed the field is inert and only the button is reachable.",
      ],
    },
  ],
  whenToUse: ["Headers and toolbars where a full search field would crowd the layout and search is used now and then."],
  whenNotToUse: [
    "Search is the main task of the page: show a full field, such as [Input](/docs/input) with a search icon.",
    "Commands and navigation across the whole app: use [Command menu](/docs/command-menu).",
  ],
};

export default meta;
