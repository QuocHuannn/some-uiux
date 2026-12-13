import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "related-links",
  title: "Related Links",
  description: "How one item connects to others, sized for a side rail: what blocks it, what it blocks, related issues and docs that mention it. Each row has a status, a key and a title along a thin guide line, long groups collapse behind Show N more, and your app supplies the data and the add form.",
  section: "Components",
  category: "Data display",
  usedFor: ["Issue side rails", "Doc backlinks", "Blockers and dependencies", "Linked decisions"],
  examples: [
    { title: "Related Links", controls: ["Rail", "240px 280px 320px", "Blocker done Read-only"], registry: ["related-links"] },
    { title: "A doc's backlinks", controls: [], registry: ["related-links"] },
    { title: "Nothing linked yet", controls: [], registry: ["related-links"] },
    { title: "A long list", controls: [], registry: ["related-links"] },
    { title: "In a 240px rail", controls: [], registry: ["related-links"] },
    { title: "When a blocker is done", controls: [], registry: ["related-links"] }
  ],
  registry: ["related-links"],
  props: [
    {
      rows: [
        { name: "groups", type: "{ id, label, tone?, items, limit? }[]", description: "The groups, in order. Empty groups are not shown." },
        { name: "groups[].tone", type: "\"default\" | \"attention\" | \"muted\"", default: "\"default\"", description: "attention gives blockers an amber label and guide line; muted is for finished links." },
        { name: "items[]", type: "{ id, title, href, key?, status?, statusLabel?, kind?, kindLabel?, done?, removeLabel?, removable? }", description: "One row. status and kind are decorative slots; statusLabel and kindLabel carry the words screen readers hear." },
        { name: "heading / headingLevel", type: "ReactNode / 2 | 3 | 4", default: "\"Links\" / 3", description: "The heading over the groups and its level in your page." },
        { name: "action", type: "ReactNode", description: "Sits at the end of the header, for example an Open in graph link." },
        { name: "limit", type: "number", default: "5", description: "Rows per group before Show N more. A single extra row is never hidden behind a button." },
        { name: "expanded / onExpandedChange", type: "string[] / (ids) => void", description: "Controls which groups show all their rows." },
        { name: "onOpen", type: "(item, group, e) => void", description: "Called when a row is clicked. Call e.preventDefault() to route inside your app." },
        { name: "renderLink", type: "(props) => ReactNode", description: "Your router's link in place of a plain anchor; spread every prop onto it." },
        { name: "onRemove", type: "(item, group) => void", description: "Adds a remove button to each row. Drop the item from groups; focus moves to the next row." },
        { name: "renderAdd / addLabel", type: "({ close }) => ReactNode / string", default: "- / \"Add link\"", description: "Your add form, opened from the Add link button, and that button's words. close() sends focus back to the button." },
        { name: "addOpen / onAddOpenChange", type: "boolean / (open) => void", description: "Controls whether the add form is open." },
        { name: "items[].removable", type: "boolean", default: "true", description: "false drops the remove button on that row, for inbound links or mentions the viewer cannot undo." },
        { name: "footer", type: "ReactNode", description: "A note under the groups, such as refs not found yet or a remove error. Shown even when nothing is linked." },
        { name: "readOnly", type: "boolean", default: "false", description: "No add or remove buttons. With nothing linked, nothing renders." },
        { name: "moveResolved", type: "(groups, { from, to, isResolved }) => groups", description: "Helper that moves resolved items to the top of another group and marks them done." }
      ]
    }
  ],
  handles: [
    "Sorts links into groups by relation, each with its own tone: blockers in amber, finished links a step fainter. Empty groups stay hidden.",
    "Renders every row as a single link: the app's status glyph, the key, a title that truncates, and a kind icon, along a thin guide line.",
    "Shows the first five rows of a long group with Show N more for the rest.",
    "Gives each removable row its own named remove button and moves focus to the next row once the app removes it.",
    "Keeps a footer under the groups for notes like refs not found yet, even when nothing is linked.",
    "Opens your own add form under a quiet Add link button and returns focus there when it closes."
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Row hovered", moves: "The row fills a step; the remove button fades in over the kind icon", timing: "120ms ease out" },
    { state: "Show N more", moves: "The hidden rows fold open", timing: "180ms open, 120ms close, ease out" },
    { state: "Add form", moves: "Appears under the button", timing: "none" },
    { state: "Touch screen", moves: "Rows grow to 36px and the remove button is always visible", timing: "none" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" }
  ],
  worksWith: [
    { slug: "issue-chip", title: "Issue Chip", note: "Its status glyph works as the row status." },
    { slug: "pill-picker", title: "Pill Picker", note: "The properties above the links in an issue rail." },
    { slug: "combobox", title: "Combobox", note: "A search for what to link, inside the add form." }
  ],
  notes: [
    {
      title: "When a blocker is done",
      paragraphs: [
        "A finished blocker no longer blocks anything, so move it out of Blocked by into Related and mark it done. Blocked by then only lists open work and disappears once it is empty.",
        "The component never reshuffles links itself. Run moveResolved over your groups before passing them in; the first example does this, and turning off Blocker done shows the raw grouping."
      ]
    },
    {
      title: "Heading and group labels",
      paragraphs: [
        "Keep the heading different from every group label. The default heading is Links, so a group can be called Related. A heading of Related over a group named Related gives screen reader users the same name twice, and the component warns about it in development."
      ]
    }
  ],
  whenToUse: [
    "The links of an issue, task or doc in its side rail: what blocks it, what it blocks, related items and backlinks.",
    "A short list of linked items with a status and a key, where people add and remove links."
  ],
  whenNotToUse: [
    "A single linked issue at the end of a row: use [Issue Chip](/docs/issue-chip).",
    "A full task list grouped by status: use [Grouped List](/docs/grouped-list)."
  ]
};

export default meta;
