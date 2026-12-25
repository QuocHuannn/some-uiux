import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "chat-indicators",
  title: "Chat Indicators",
  description:
    "The small signals of a messaging thread: who is typing, whether your message was sent, delivered or read (with Retry when it failed), a divider at the first unread message, a sticky day pill, and a Jump to latest button with a count.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Show who is typing in a team or support chat", "Confirm a message was delivered and read", "Mark where unread messages start", "Label days in a long thread", "Bring a reader back to new messages"],
  examples: [{ title: "Chat Indicators", controls: ["Typing", "Your message", "Thread"], registry: ["chat-indicators"] }],
  registry: ["chat-indicators"],
  props: [
    {
      title: "TypingIndicator",
      rows: [
        { name: "names / label", type: "string[] / string", description: "“Ana is typing”, “Ana and Kofi are typing”, “Ana, Kofi and 2 others are typing”; or your own sentence." },
        { name: "visible", type: "boolean", default: "true", description: "Show it. The live region stays mounted so it is heard when it appears." },
        { name: "avatar / variant", type: "ReactNode / bubble | inline", default: "– / bubble", description: "A bubble in the thread, or a small line under a composer." },
      ],
    },
    {
      title: "DeliveryStatus",
      rows: [
        { name: "status", type: "sending | sent | delivered | read | failed", description: "Clock, one tick, two ticks, two accent ticks, red mark." },
        { name: "time / showLabel / label", type: "string / boolean / string", description: "Time before the icon; the word after it (always for failed); your wording such as “Read by Maya”." },
        { name: "onRetry", type: "() => void", description: "Adds Retry when the message failed." },
      ],
    },
    {
      title: "UnreadDivider, DatePill, JumpToLatest",
      rows: [
        { name: "UnreadDivider count", type: "number", description: "“3 new messages”; or pass children." },
        { name: "DatePill date / now / locale / sticky", type: "Date | string / Date | string / string / boolean", default: "– / reader's clock / en-US / true", description: "Today, Yesterday, a weekday this week, then dates. Sticks to the top while its day scrolls by. A date of a day alone, \"2026-12-11\", is that day for everyone; a moment counts on the reader's calendar (in UTC in server HTML)." },
        { name: "JumpToLatest visible / count / label", type: "boolean / number / string", default: "– / 0 / Jump to latest", description: "Floats over the thread while the reader is scrolled up; inert and out of the tab order when hidden." },
        { name: "typingText / formatDay", type: "helpers", description: "The sentences the parts use, for your own UI." },
      ],
    },
  ],
  handles: [
    "Builds the typing sentence from names, breathes three dots, and pauses them while offscreen.",
    "Shows delivery with an icon and a name for screen readers; read adds the accent colour and the word, failed adds “Not sent” and Retry.",
    "Marks the first unread message with an accent divider that says how many follow.",
    "Labels each day with a pill that sticks while its messages pass, worded relative to today without hydration mismatches.",
    "Floats a Jump to latest pill with the number of new messages while the reader is away from the end.",
  ],
  states: [
    { state: "Typing dots", moves: "Each dot rises and brightens in turn", timing: "1.4s loop" },
    { state: "Typing appears", moves: "It rises 6px and fades in", timing: "200ms, ease out" },
    { state: "Jump to latest", moves: "It rises and grows from 95% as it appears, the reverse as it goes", timing: "200ms, ease out" },
    { state: "Reduced motion", moves: "Dots stay still and full; the pill only fades", timing: "0ms" },
  ],
  worksWith: [
    { slug: "message-scroller", title: "Message Scroller", note: "Drive JumpToLatest from useMessageScrollerScrollable, as its example does." },
    { slug: "reply-preview", title: "Reply Preview", note: "The other half of a team chat thread." },
    { slug: "avatar", title: "Avatar", note: "Put the typer's avatar before the bubble." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The typing indicator is a polite status: “Ana is typing” is heard when it appears.",
        "- Delivery icons are images with names (“Delivered”); read and failed never rely on colour alone.",
        "- The unread divider is a separator with its text as the name.",
        "- The day pill is a time element with the ISO date.",
        "- JumpToLatest is inert while hidden, so it is never a hidden tab stop.",
      ],
    },
  ],
  whenToUse: ["Messaging between people, or people and agents, where presence and delivery matter.", "Long threads that span days or collect unread messages."],
  whenNotToUse: [
    "What an AI is doing before it answers: use [Thinking State](/docs/thinking-state).",
    "Status of a streaming AI reply: use Stream Status.",
  ],
};

export default meta;
