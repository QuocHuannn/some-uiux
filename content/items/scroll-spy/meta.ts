import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-spy",
  title: "Scroll Spy",
  description: "A table of contents that follows the reader. The link of the section in view is marked as you scroll a container or the page, a click scrolls its section in under the sticky header, and the end of the scroll always lights the last item. Vertical beside the content or horizontal as a bar of tabs.",
  section: "Components",
  category: "Navigation",
  usedFor: ["A table of contents beside a long article or docs page", "Sticky category tabs over a long list on a phone", "A settings page with one long scroll of groups", "Jump links in a report or changelog"],
  examples: [
    { title: "Scroll Spy", controls: ["Update the URL hash"], registry: ["scroll-spy"] },
    { title: "Sticky tabs on a phone", controls: [], registry: ["scroll-spy"] },
    { title: "Many sections, long titles", controls: [], registry: ["scroll-spy"] },
  ],
  registry: ["scroll-spy"],
  props: [
    {
      rows: [
        { name: "items", type: "ScrollSpyItem[]", description: "{ id, label, level? }. `id` is the id of the section element; `level` 2 or 3 indents the link in a vertical list." },
        { name: "container", type: "RefObject<HTMLElement> | HTMLElement | null", default: "the page", description: "The element that scrolls. Leave it out when the page itself scrolls." },
        { name: "offset", type: "number", default: "0", description: "Height of a sticky header over the top of the scroller, in px. A click scrolls the section in just under it, and a section counts as read once it passes below it." },
        { name: "orientation", type: "\"vertical\" | \"horizontal\"", default: "\"vertical\"", description: "Vertical: a list with a line on its left edge. Horizontal: a bar of tabs that scrolls sideways, fades its clipped ends and keeps the active tab in view." },
        { name: "title", type: "ReactNode", description: "A small heading above a vertical list. It also names the nav." },
        { name: "label", type: "string", default: "\"On this page\"", description: "Name of the nav for screen readers when there is no title." },
        { name: "maxHeight", type: "number | string", description: "Caps a vertical list; it scrolls inside and keeps the active link in view without moving the page." },
        { name: "hash", type: "boolean", default: "false", description: "Keep the URL hash on the active section with history.replaceState (no new history entries), and open at the section the hash names." },
        { name: "onActiveChange", type: "(id: string) => void", description: "The active section changed, on scroll or on a click." },
        { name: "useScrollSpy(ids, options)", type: "{ active, scrollTo(id) }", description: "The same tracking without the nav, for a nav of your own. Takes container, offset, hash and onActiveChange." },
      ],
    },
  ],
  handles: [
    "Watches the sections with an IntersectionObserver and the scroll position, so content that grows or shrinks without a scroll (images loading, a section opening) still moves the highlight.",
    "Picks the last section whose heading has passed a reading line a quarter of the way down, below the sticky header, so the highlight changes when a heading reaches the top area rather than only when it touches the edge.",
    "Slides the reading line down over the last stretch of scrolling, so short sections at the bottom each take their turn and the end of the scroll always lights the last item.",
    "Holds the clicked item while its smooth scroll runs, and hands control back the moment you scroll, wheel, touch or press a scrolling key.",
    "Moves focus to the section after a click, like following a link, so the next Tab continues in the content. The section gets tabindex -1 and no focus ring.",
    "Leaves Ctrl, Cmd, Shift and middle clicks to the browser: the links are real anchors that open in a new tab.",
  ],
  states: [
    { state: "Active section changes", moves: "The bar slides to the new link (transform only) and its text turns from muted to foreground", timing: "base, ease in-out" },
    { state: "Click a link", moves: "The scroller scrolls smoothly to the section under the header", timing: "browser smooth scroll" },
    { state: "Horizontal bar overflows", moves: "Clipped ends fade; the active tab scrolls into view inside the bar", timing: "smooth scroll" },
    { state: "First render", moves: "The bar appears in place with no slide", timing: "instant" },
    { state: "Reduced motion", moves: "Clicks jump to the section, the bar moves without sliding", timing: "0ms" },
  ],
  worksWith: [
    { slug: "tabs", title: "Tabs", note: "Tabs switch between panels; a scroll spy marks where you are in one long panel." },
    { slug: "markdown-stream", title: "Markdown Stream", note: "Give the rendered headings ids and list them as items for a contents list beside an answer." },
    { slug: "sidebar", title: "Sidebar", note: "The sidebar takes the page navigation, the spy the contents of the current page." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Every item is a link on the Tab order. Enter scrolls to its section and moves focus there, so Tab then continues in the content. Arrow keys, Page Up, Page Down, Home, End and Space scroll the content as usual and release a clicked item.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The list is a nav landmark named by its title or label. The active link has aria-current=\"location\", and it is marked by the bar as well as by its colour. A scroller with no links of its own needs tabindex 0, a role of region and a name so keyboard users can scroll it, as in the examples.",
      ],
    },
  ],
  whenToUse: ["A long page or panel with headed sections that readers jump between.", "Category tabs over one long scrolling list, such as a menu or a settings page."],
  whenNotToUse: [
    "Content split into separate panels that show one at a time: use [Tabs](/docs/tabs).",
    "Navigation between pages rather than sections of one page: use [Sidebar](/docs/sidebar) or [Breadcrumb](/docs/breadcrumb).",
  ],
};

export default meta;
