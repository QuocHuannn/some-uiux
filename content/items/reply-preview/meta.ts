import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reply-preview",
  title: "Reply Preview",
  description:
    "Threaded replies in a chat: the strip above the composer that says who you are replying to, the quote inside the sent reply that jumps back to the original, and a highlight for the message it lands on. Escape or ✕ cancels.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Reply to a specific message in a busy thread", "Answer one question among several", "Point back to what an agent said earlier", "Navigate from a reply to its original"],
  examples: [{ title: "Reply Preview", controls: [], registry: ["reply-preview"] }],
  registry: ["reply-preview"],
  props: [
    {
      title: "ReplyPreview",
      rows: [
        { name: "author / text", type: "string", description: "Who wrote the message you reply to, and the message as plain text (cut to one line)." },
        { name: "own", type: "boolean", description: "Your own message: reads “Replying to yourself”." },
        { name: "onCancel", type: "() => void", description: "✕, or Escape while focus is in the strip. Use useReplyEscape for the composer's field." },
        { name: "onJump", type: "() => void", description: "Makes the quote a button that shows the original." },
        { name: "avatar / lines", type: "ReactNode / 1 | 2", default: "– / 1", description: "Small avatar; two lines of quote." },
      ],
    },
    {
      title: "ReplyReference",
      rows: [
        { name: "author / text", type: "string", description: "The original's author and text, cut to two lines." },
        { name: "onClick", type: "() => void", description: "Makes it a button; call highlightMessage on the original." },
        { name: "missing", type: "boolean", description: "The original was deleted: says so, nothing to jump to." },
        { name: "tone", type: "default | inverse", default: "default", description: "inverse on your own accent bubble." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "highlightMessage(el)", type: "(HTMLElement | null) => void", description: "Scrolls the message to the middle, focuses it (give it tabIndex={-1}) and flashes a tint." },
        { name: "useReplyEscape(ref, active, onCancel)", type: "hook", description: "Escape in the composer's field cancels the reply, unless something else used the key." },
      ],
    },
  ],
  handles: [
    "Shows who you are replying to and the first line of their message above the composer, and announces it once.",
    "Cancels with ✕ or Escape, from the strip or from the text field, and keeps focus in the field.",
    "Quotes the original at the top of the sent reply, in the bubble's own colours, and says when the original was deleted.",
    "Jumps from a quote to its original: scrolls it into the middle of the thread, moves focus there and flashes it.",
  ],
  states: [
    { state: "Strip appears", moves: "It rises 6px and fades in", timing: "200ms, ease out" },
    { state: "Jump to the original", moves: "Smooth scroll, then a tint that fades out", timing: "1.4s" },
    { state: "Reduced motion", moves: "Strip appears in place; the jump is instant and the tint holds, then clears", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "Put the strip above it while a reply is being written." },
    { slug: "message-scroller", title: "Message Scroller", note: "Use scrollToMessage with the original's id instead of scrollIntoView." },
    { slug: "reaction-bar", title: "Reaction Bar", note: "Reply and react together in the hover actions of a message." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The strip is a named group (“Replying to Maya”) with a status line, so the change is heard when a reply starts.",
        "- The quote and the reference are real buttons with names that say where they go.",
        "- highlightMessage moves focus to the original, so the keyboard continues from there; with reduced motion nothing slides.",
      ],
    },
  ],
  whenToUse: ["Group chats and support threads where several conversations interleave.", "Pointing at one earlier agent message when you ask a follow-up."],
  whenNotToUse: [
    "Quoting a selected passage of an AI answer: use [Quote Reply](/docs/quote-reply).",
    "Discussions that branch into their own threads: use [Comment](/docs/comment).",
  ],
};

export default meta;
