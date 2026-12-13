import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "message-edit",
  title: "Message Edit",
  description: "Your own chat message with Copy and Edit. Edit turns the bubble into an editor in place, warns when sending starts a new branch, sends on Enter, cancels on Escape and shows Sending until the edit lands.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Fixing a typo in a question", "Rephrasing a prompt to get a better answer", "Branching a conversation from an earlier message"],
  examples: [
    { title: "Message Edit", controls: ["Saving", "Works · Fails"], registry: ["message-edit", "message-branches"] },
    { title: "Editing, with replies below", controls: [], registry: ["message-edit"] }
  ],
  registry: ["message-edit"],
  props: [
    {
      rows: [
        { name: "value", type: "string", description: "The message as it was sent." },
        { name: "onSave", type: "(text) => void | Promise", description: "Sends the edited, trimmed text. A promise shows Sending until it settles; a rejection keeps the editor open with an error." },
        { name: "editing / defaultEditing / onEditingChange", type: "boolean / boolean / (editing) => void", default: "false", description: "Controlled or uncontrolled edit mode." },
        { name: "discards", type: "number", default: "0", description: "Replies after this message. Above 0 the editor says they stay on the current branch." },
        { name: "children", type: "ReactNode", description: "Rich content for the bubble (attachments, mentions). Default: value as text." },
        { name: "extra", type: "ReactNode", description: "Always shown under the bubble, before Copy and Edit, e.g. a BranchSwitcher. Pass it only when it has something to show (two or more versions), or the row stays as an empty band." },
        { name: "maxRows / copy", type: "number / boolean", default: "8 / true", description: "Lines before the editor scrolls; show Copy." }
      ]
    }
  ],
  handles: [
    "Shows your message as a bubble with Copy and Edit beside it (under it, next to extra, when you pass one): on hover or focus with a mouse, always on touch screens. Hidden, they take no space under the bubble.",
    "Turns the bubble into a growing editor in place, with the caret at the end of the text.",
    "Sends on Enter (Shift+Enter adds a line, IME composition is respected) and cancels on Escape; focus returns to Edit.",
    "Keeps Send disabled while the text is empty or unchanged, shows Sending while the save is pending, and stays open with an error if it fails.",
    "Warns that sending starts a new branch when replies follow the message."
  ],
  states: [
    { state: "Hover or focus", moves: "Copy and Edit fade in", timing: "120ms" },
    { state: "Edit", moves: "The editor fades in where the bubble was", timing: "180ms, ease out" },
    { state: "Sending", moves: "Send shows a spinner and a sweep", timing: "until it settles" },
    { state: "Reduced motion", moves: "No fades or sweep", timing: "0ms" }
  ],
  worksWith: [
    { slug: "message-branches", title: "Message Branches", note: "Pass BranchSwitcher as extra to step between the edits." },
    { slug: "chat-thread", title: "Chat Thread", note: "Render it in a user ChatMessage with bubble={false}." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The editor is a named group with a labelled field; the branch warning is attached to the field as its description.",
        "- Copy and Edit are named buttons with tooltips, reachable by Tab even while faded out.",
        "- Escape cancels and returns focus to Edit; Sent and Copied are announced in an always-mounted polite region, and a failed save is an alert."
      ]
    }
  ],
  whenToUse: ["Letting people fix or rephrase a message they already sent."],
  whenNotToUse: ["Writing a new message: use [Chat Composer](/docs/chat-composer)."]
};

export default meta;
