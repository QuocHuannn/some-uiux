import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "message-queue",
  title: "Message Queue",
  description: "Follow-ups you send while the agent is still working wait in a queue: drag or arrow-key them into order, edit or remove them, send one now, or pause the queue so nothing goes out on its own.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Coding agents that take minutes per task", "Stacking follow-ups without interrupting a run", "Reviewing what will be sent next"],
  examples: [{ title: "Message Queue", controls: [], registry: ["message-queue", "chat-composer"] }],
  registry: ["message-queue"],
  props: [
    {
      rows: [
        { name: "items", type: "QueuedMessage[]", description: "{ id, text }, next first." },
        { name: "onItemsChange", type: "(items) => void", description: "The new list after a reorder, edit or remove. The queue is controlled." },
        { name: "onSendNow", type: "(item) => void", description: "Shows Send now on each row; usually you stop the current reply and send this one." },
        { name: "running", type: "ReactNode", description: "What the agent is doing now, in a row above the queue with a spinner." },
        { name: "paused / onPausedChange", type: "boolean / (paused) => void", description: "Hold the queue. With onPausedChange a Pause / Resume button shows; you decide what paused means for sending." }
      ]
    }
  ],
  handles: [
    "Lists the waiting messages in order with their position, and says when they will send (or that the queue is paused).",
    "Reorders by dragging a row's handle (mouse, pen or touch), or by focusing the handle and pressing Up and Down; other rows glide out of the way.",
    "Edits a row in place (Enter saves, Escape cancels), removes it, or sends it now; focus moves to the next row after a remove.",
    "Slides new rows in and collapses removed ones, and shows what the agent is working on above the list.",
    "Announces moves (\"Moved to position 2 of 3\") and removals politely."
  ],
  states: [
    { state: "Row added", moves: "Opens from 0 height and slides down 6px", timing: "180ms, ease out" },
    { state: "Row removed", moves: "Collapses and fades", timing: "120ms, ease out" },
    { state: "Reorder", moves: "Rows glide to their new place", timing: "200ms, ease out" },
    { state: "Dragging", moves: "The row lifts with a shadow and follows the pointer", timing: "live" },
    { state: "Reduced motion", moves: "Rows appear, leave and move instantly", timing: "0ms" }
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "Place the queue above it; while the agent works, sends go into the queue." },
    { slug: "thinking-state", title: "Thinking State", note: "Shows the steps of the run that the queue is waiting on." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The queue is a named region with an ordered list.",
        "- Each handle is a button named by its message and position, described with \"Press Up or Down Arrow to move it\".",
        "- Edit, Send now and Remove are named per message, and stay reachable by Tab while faded out.",
        "- Moves and removals are announced in a polite live region."
      ]
    }
  ],
  whenToUse: ["An agent that works for a while, where people want to line up what comes next."],
  whenNotToUse: ["A chat that answers in seconds: just disable Send while it streams, as [Chat Composer](/docs/chat-composer) does."]
};

export default meta;
