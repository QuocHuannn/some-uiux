import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "message-scroller",
  title: "Message Scroller",
  description:
    "The scroll plumbing of a chat: it follows the newest message while it streams, lets go the moment the reader scrolls up, places a new question at the top with room for its answer, keeps the reader's place when older history loads above, and offers jump buttons.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Scroll a chat thread while answers stream", "Load older history without losing the reader's place", "Open a long conversation at the right spot", "Jump to a message by id"],
  examples: [{ title: "Message Scroller", controls: ["Ask", "History", "Follow the end"], registry: ["message-scroller"] }],
  registry: ["message-scroller"],
  props: [
    {
      title: "MessageScroller",
      rows: [
        { name: "autoScroll", type: "boolean", default: "true", description: "Follow the newest message while the reader is at the end. Scrolling up by wheel, touch, keys or the scrollbar lets go." },
        { name: "defaultScrollPosition", type: "end | start | last-anchor", default: "end", description: "Where the thread opens. last-anchor opens at the reader's last question when its answer is too long to fit." },
        { name: "scrollPreviousItemPeek", type: "number", default: "64", description: "How much of the previous message stays visible above a new question." },
        { name: "scrollEdgeThreshold / scrollMargin", type: "number", default: "8 / 0", description: "How close to an edge counts as at it; room kept above a target." },
      ],
    },
    {
      title: "Parts",
      rows: [
        { name: "MessageScrollerViewport", type: "div", description: "The scrolling element: a focusable region named “Messages”. preserveScrollOnPrepend (default true) keeps the reader's place when rows are added above." },
        { name: "MessageScrollerContent", type: "div", description: "The column, a polite log. Use gap and padding on it; the reserved room below an anchored question lives here." },
        { name: "MessageScrollerItem", type: "div", description: "One row. messageId for scrollToMessage; scrollAnchor on the reader's own messages." },
        { name: "MessageScrollerButton", type: "button", description: "direction end or start. Shows while there is more that way; after the jump, focus moves to the viewport." },
        { name: "useMessageScroller()", type: "{ scrollToEnd, scrollToStart, scrollToMessage }", description: "Commands for your own controls. scrollToMessage waits for a row that is not mounted yet." },
        { name: "useMessageScrollerScrollable()", type: "{ start, end }", description: "Whether there is more above and below; re-renders only when that changes. Also on the root as data-scrollable." },
      ],
    },
  ],
  handles: [
    "Follows the end while an answer streams, without flashing the jump button on every chunk, and lets go the moment the reader scrolls up.",
    "Places a new question from the reader at the top of the view with the previous message peeking above it, reserving room below so the answer streams into view; once the answer fills the view, it follows the end again.",
    "Keeps the first visible message exactly where it was when older history is added above, including in browsers without native scroll anchoring.",
    "Opens at the end, the start, or the last question, before the first paint.",
    "Scrolls to a message by id, also one that mounts later.",
    "Shows jump buttons only while there is more that way, and keeps them out of the tab order when hidden.",
  ],
  states: [
    { state: "First render", moves: "Nothing. It opens at its position before paint", timing: "none" },
    { state: "Following", moves: "The view stays on the last line as it grows", timing: "per frame" },
    { state: "Jump", moves: "Smooth scroll to the end or start", timing: "browser smooth scroll" },
    { state: "Jump button", moves: "It rises and grows from 95% as it appears", timing: "200ms, ease out" },
    { state: "Reduced motion", moves: "The button only fades", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-indicators", title: "Chat Indicators", note: "JumpToLatest, the day pill and the typing indicator sit inside it." },
    { slug: "chat-composer", title: "Chat Composer", note: "The input under it." },
    { slug: "markdown-stream", title: "Markdown Stream", note: "Render streamed answers inside an Item." },
  ],
  notes: [
    {
      title: "How it decides",
      paragraphs: [
        "It is in one of four modes: following the end, free (the reader scrolled), anchored (holding a new question at the top while its answer streams) or settling (a jump in flight). A ResizeObserver on the viewport and the content and a MutationObserver on the rows drive it, coalesced into one frame. Only Items count as rows; give the Content gap and padding rather than wrapping rows in extra elements.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "- The viewport is a focusable region, so Page Up, Page Down, Home and End scroll it; using them lets go of following.",
        "- The content is a polite log with additions only, so new messages are read once.",
        "- Jump buttons are named, inert while hidden, and move focus to the viewport after the jump.",
      ],
    },
  ],
  whenToUse: ["Any chat or agent thread whose messages stream or arrive while someone reads.", "Threads with paged history above."],
  whenNotToUse: [
    "A finished, static list: a plain scroll area is enough.",
    "Logs that only ever append and never need anchoring: [Scroll Progress](/docs/scroll-progress) or a plain list.",
  ],
};

export default meta;
