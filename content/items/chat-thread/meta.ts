import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "chat-thread",
  title: "Chat Thread",
  description: "The scrolling body of a chat: it stays on the newest line while a reply streams, lets the reader scroll up in peace, and offers a Jump to latest button that counts what arrived meanwhile. With message rows for you, the assistant and notices, and day separators.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Assistant chat screens", "Support and copilot side panels", "Agent run conversations", "Team threads with a bot"],
  examples: [
    { title: "Chat Thread", controls: [], registry: ["chat-thread", "markdown-stream", "message-actions", "chat-composer"] },
    { title: "Empty thread", controls: [], registry: ["chat-thread", "markdown-stream", "chat-composer"] }
  ],
  registry: ["chat-thread"],
  props: [
    {
      title: "ChatThread",
      rows: [
        { name: "children", type: "ReactNode", description: "ChatMessage and ChatDay rows, or your own. A row with data-chat-message counts as a message for the Jump button." },
        { name: "empty", type: "ReactNode", description: "Shown in place of the messages when there are none." },
        { name: "footer", type: "ReactNode", description: "Pinned under the scrolling area, e.g. a Chat Composer." },
        { name: "threshold", type: "number", default: "40", description: "How close to the end, in px, still counts as at the end." },
        { name: "onAtBottomChange", type: "(atBottom: boolean) => void", description: "The reader left or came back to the newest line, e.g. to mark messages read." },
        { name: "ref", type: "Ref<ChatThreadHandle>", description: "{ scrollToBottom(smooth?), isAtBottom() } for your own Jump control." },
        { name: "aria-label / className / contentClassName", type: "string", default: "\"Conversation\"", description: "Name of the log, classes for the box (give it a height) and for the column of messages (default 720px wide, centred)." }
      ]
    },
    {
      title: "ChatMessage",
      rows: [
        { name: "role", type: "\"user\" | \"assistant\" | \"system\"", description: "Your own message is a bubble on the right, the assistant's runs full width, a system notice is a centred line." },
        { name: "name / avatar / time", type: "string / ReactNode / string", description: "Who and when. Shown above assistant messages, on hover next to your own, and always in the message's accessible name." },
        { name: "streaming", type: "boolean", description: "The reply is still arriving: the message is aria-busy, so a screen reader reads it once it settles." },
        { name: "actions", type: "ReactNode", description: "Under the message: Message Actions, a branch switcher, a stream status." },
        { name: "bubble", type: "boolean", default: "true", description: "false renders your own message without the bubble, for content that brings its own (Message Edit)." }
      ]
    },
    {
      title: "ChatDay",
      rows: [{ name: "label", type: "string", description: "The day, e.g. \"Yesterday\" or \"Mon, Dec 1\"." }]
    }
  ],
  handles: [
    "Opens at the newest message and follows the end while content grows: tokens streaming in, a table appearing, an image loading.",
    "Stops following the moment the reader scrolls up (wheel, touch, keys or the scrollbar), so a streaming reply never pulls the page from under them.",
    "Shows a Jump to latest button while scrolled up, which counts messages that arrived meanwhile (\"3 new messages\") and glides back down.",
    "Jumps back to the end when you send a message of your own.",
    "Lays out your messages as bubbles with the time on hover, assistant messages full width with avatar, name and time, notices as centred lines, and day separators."
  ],
  states: [
    { state: "Following the end", moves: "Nothing moves; new lines push the thread up", timing: "none" },
    { state: "Scrolled up", moves: "Jump button rises and fades in", timing: "180ms, ease out" },
    { state: "Jump", moves: "Smooth scroll to the newest line", timing: "browser smooth scroll" },
    { state: "Reduced motion", moves: "Button appears and the jump is instant", timing: "0ms" }
  ],
  worksWith: [
    { slug: "markdown-stream", title: "Markdown Stream", note: "Render each assistant message with it while it streams." },
    { slug: "message-actions", title: "Message Actions", note: "Pass it as actions once a reply has finished." },
    { slug: "chat-composer", title: "Chat Composer", note: "Pass it as footer; sending jumps the thread to the end." },
    { slug: "message-edit", title: "Message Edit", note: "Render your own messages with bubble={false} and Message Edit inside." },
    { slug: "stream-status", title: "Stream Status", note: "Under a reply that stopped, dropped or failed." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The scrolling area is a named log (role=\"log\") that takes focus, so arrow keys, Page Up and Down, Home and End scroll it.",
        "- Each message is an article named by who sent it and when; a streaming one is aria-busy until it settles.",
        "- The Jump button is out of the tab order while hidden (inert) and says how many messages are new.",
        "- Day separators are separators named by their day."
      ]
    }
  ],
  whenToUse: ["Any chat or agent conversation that grows while people read it."],
  whenNotToUse: [
    "A one-shot answer card: use [AI Answer](/docs/ai-answer).",
    "A whole chat screen with sidebar and model picker: use [Screen Chat](/docs/screen-chat)."
  ]
};

export default meta;
