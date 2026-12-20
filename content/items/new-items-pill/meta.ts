import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "new-items-pill",
  title: "New Items Pill",
  description:
    "A “3 new” pill for a live feed that never yanks the reader. Items that arrive while someone reads further down are added above without moving what they are looking at; a pill floats over the edge and counts them; pressing it glides back to the newest and focuses the list. useNewItems does the scroll work for any container, newest-first feeds and logs that grow at the bottom alike.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Newest-first feeds: comments, reports, mentions, an activity stream",
    "Logs and consoles that grow at the bottom while someone reads an earlier line",
    "Any list a server pushes to while people are reading it",
  ],
  examples: [
    { title: "New Items Pill", controls: ["Arrivals", "Live Paused", "Add now"], registry: ["new-items-pill"] },
    { title: "Log tail", controls: ["Output", "Slow Fast Stopped"], registry: ["new-items-pill"] },
  ],
  registry: ["new-items-pill"],
  props: [
    {
      title: "useNewItems(options)",
      rows: [
        { name: "count", type: "number", default: "required", description: "How many items have arrived so far: the list length, or a running total when the list drops old items to stay short." },
        { name: "anchor", type: "\"top\" | \"bottom\"", default: "\"top\"", description: "Where the newest items appear." },
        { name: "threshold", type: "number", default: "24", description: "How close to the anchor edge, in px, still counts as reading the newest." },
        { name: "returns scrollProps", type: "{ ref, tabIndex, style }", description: "Spread on the scroll container (fixed height, overflow-y auto). Put the items in one wrapper inside it: the rows are what holds the reader's place." },
        { name: "returns unread / pinned", type: "number / boolean", description: "Items that came in while the reader was away from the anchor, and whether they are at it now." },
        { name: "returns jump", type: "() => number", description: "Glides to the newest, focuses the list, clears the count and returns how many were unread (to mark them)." },
      ],
    },
    {
      title: "NewItemsPill",
      rows: [
        { name: "count", type: "number", default: "required", description: "Usually `unread`. The pill shows while it is above 0." },
        { name: "onJump", type: "() => void", default: "required", description: "Usually `jump` from the hook." },
        { name: "anchor", type: "\"top\" | \"bottom\"", default: "\"top\"", description: "The edge it floats on and points to; match the hook." },
        { name: "noun", type: "(count) => string", default: "\"new item(s)\"", description: "The words after the number: \"new reports\", \"new lines\"." },
        { name: "max", type: "number", default: "99", description: "Above it the pill reads 99+." },
        { name: "announce", type: "boolean", default: "true", description: "Read the count out politely after a short pause, once per burst. Turn it off for a fast log, or when several feeds share a page." },
        { name: "className", type: "string", description: "On the positioning layer (it sits inside a `relative` box that also holds the scroller)." },
      ],
    },
  ],
  handles: [
    "The reader's place is held to the pixel when items land above them, in Safari too: native scroll anchoring is off, and the hook keeps the row at the top of the view where it was.",
    "A capped list that drops old rows as new ones land keeps the place as well, in both directions: only rows above that row move the view, so rows dropped below it (or old log lines trimmed above a tail) never shift it.",
    "Rows that change height after they land (an entrance, an image, a row that opens) keep the place too, through a resize observer on the list.",
    "At the anchor edge new items show as they come: a top feed stays at the top, a bottom log keeps following its tail.",
    "Scrolling back to the edge by hand clears the count, the same as pressing the pill.",
    "While the jump glides home, passing positions do not count as reading away; a wheel, touch or key from the reader ends the glide at once.",
    "The pill goes away under the press, so focus moves to the list itself, where the arrow keys scroll.",
    "A list that drops old items still counts arrivals, by passing a running total as count.",
    "Bursts are announced once, after a 700ms pause, in a polite live region; the pill's name says what pressing it does.",
  ],
  states: [
    { state: "Pill appears", moves: "Drops 10px in from its edge and grows from 94% on the pop curve", timing: "670ms" },
    { state: "Count changes", moves: "Only the digits that change roll", timing: "420ms" },
    { state: "Pill pressed", moves: "Fades and shrinks to 96% while the list glides home", timing: "120ms; smooth scroll" },
    { state: "Reduced motion", moves: "The pill appears and goes at once and the list jumps without a glide", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-thread", title: "Chat Thread", note: "A whole chat body with its own Jump to latest; use the pill for feeds and logs that are not a chat." },
    { slug: "activity-feed", title: "Activity Feed", note: "A finished feed block with read state and filters, and its own new-updates pill." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The scroll container is focusable so keyboard users can scroll it, and it takes focus after a jump because the pill they pressed is gone. Give it a role and a name (a region, or a log with aria-live off for fast output). The count is announced politely once a burst settles, never on every item.",
      ],
    },
  ],
  whenToUse: [
    "Content arrives while people read, and moving the list under them would lose their place.",
    "A log or console that should follow its tail until someone scrolls up to read.",
  ],
  whenNotToUse: [
    "A chat with streaming replies: [Chat Thread](/docs/chat-thread) or [Message Scroller](/docs/message-scroller) also handle a reply that grows in place.",
    "Lists that only change when the person asks (a refresh, a filter): there is nothing to hold back.",
  ],
};

export default meta;
