import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "undo-toast",
  title: "Undo Toast",
  description: "A list where archiving or deleting is one click with a way back. The row slips aside and its gap closes, a toast rises with a countdown ring, and further removals merge into the same toast. Undo, or Cmd/Ctrl+Z, reopens every row in its exact place. When the window closes the batch is committed, and a failed commit brings the rows back and says so.",
  section: "Components",
  category: "Feedback",
  usedFor: ["Archive or delete in an inbox or notification list", "Bulk triage of tasks or files with one summary toast", "Remove from a list without a confirmation dialog", "Deferred or optimistic server deletes with a safe way back"],
  examples: [
    { title: "Undo Toast", controls: ["Rows", "Six One Long text", "Commit", "Succeeds Fails", "Undo", "Instant Slow"], registry: ["undo-toast", "avatar", "button"] },
    { title: "File list", controls: [], registry: ["undo-toast", "button"] },
  ],
  registry: ["undo-toast"],
  props: [
    {
      title: "UndoToast",
      rows: [
        { name: "getKey", type: "(item) => string", description: "Required. A stable key per item, so a removed and restored row keeps its identity." },
        { name: "renderItem", type: "(item, ctx) => ReactNode", description: "Required. ctx.remove(kind) removes the row, ctx.removed is true while it is folded and ctx.restoredAt changes each time it comes back." },
        { name: "label", type: "string", description: "Required. Accessible name of the list." },
        { name: "items / defaultItems / onItemsChange", type: "T[] / T[] / (items) => void", description: "Removed rows stay in items, folded, until their batch commits; then onItemsChange receives the list without them. Never called while undo is still possible." },
        { name: "actions", type: "Record<string, { label, done, icon? }>", default: "archive, delete", description: "Kinds of removal. label is the verb for failure copy, done the past tense for the toast. The first key is the default kind." },
        { name: "noun", type: "[string, string]", default: '["item", "items"]', description: "How the toast names what went: Message archived for one, 4 messages archived for several. A batch of different kinds lists each count, e.g. 3 archived, 2 deleted." },
        { name: "duration", type: "number", default: "6000", description: "Length of the undo window in ms. Each new removal resets it to full; it stands still under the pointer, with focus inside the toast, and in a background tab." },
        { name: "onRemove / onUndo", type: "(entries) => void | Promise", description: "For optimistic updates: send in onRemove, reverse in onUndo. A promise from onUndo shows Restoring; a rejection keeps the rows removed and restarts the countdown." },
        { name: "onCommit", type: "(entries) => void | Promise", description: "When the window closes, or at once when the list goes away before that, with every entry and its original index. A rejection opens the rows again and shows Couldn’t archive message. When the list goes away, onItemsChange follows at once instead of after the promise, so give each list its own state if you swap lists with a key." },
        { name: "undoShortcut", type: "boolean", default: "true", description: "Cmd+Z on Apple devices, Ctrl+Z elsewhere, except inside a text field. Mouse and trackpad users also see the keys printed next to Undo." },
        { name: "pauseOnHover", type: "boolean", default: "true", description: "Hovering or focusing the toast holds the countdown." },
        { name: "empty", type: "ReactNode", description: "Shown, rising in, once every row is gone." },
        { name: "toastPlacement", type: '"container" | "viewport"', default: '"container"', description: "container keeps the toast inside the list's box near its lower edge (leave about 76px of padding there); viewport pins it near the lower edge of the screen." },
        { name: "ref", type: "Ref<{ remove, undo, commit }>", description: "For toolbars, bulk actions and tests." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
    {
      title: "UndoToastRow",
      rows: [
        { name: "title / description", type: "ReactNode", description: "The title stays on one line; the description gets two lines on a phone and one on wider screens, ending in an ellipsis." },
        { name: "leading", type: "ReactNode", description: "Media before the text, such as an avatar." },
        { name: "meta", type: "ReactNode", description: "Right-aligned metadata that fades out while the actions show, in the same cell, so nothing reflows." },
        { name: "actions", type: "ReactNode", description: "Usually UndoToastRowAction buttons. Shown on hover and focus, always on touch screens." },
        { name: "shortcuts", type: "Record<string, () => void>", description: "Single keys while the row itself is focused: { e: archive, Backspace: remove }." },
        { name: "label / unread / className", type: "string / boolean / string", description: "Accessible name, a heavier title, classes." },
      ],
    },
    {
      title: "UndoToastRowAction",
      rows: [{ name: "label / icon / onClick", type: "string / ReactNode / () => void", description: "A round icon button named and tooltipped by its label. The click does not reach the row." }],
    },
  ],
  handles: [
    "Removed rows stay in your array, folded and inert, until the batch commits: undo puts each back at its exact index, top to bottom",
    "The gap closes on the glide curve while the content slips 28px aside; restored rows reopen 35ms apart with a faint accent glow",
    "A single toast covers the whole batch: each extra removal joins it, the number rolls up, the timer starts over and the toast bumps once",
    "The countdown is a single animation on the ring, so hovering, focusing or hiding the tab stops it exactly where it is",
    "Keyboard focus always has somewhere to go: removing the row you are on lands you on the matching control one row down (or up), the final row sends you to Undo, Undo returns you to the earliest restored row, and a toast that closes while focused hands focus back to the list",
    "Deferred and optimistic servers both work, with Restoring, Couldn’t undo and Couldn’t archive states",
    "Every change is announced once, in words, in a polite live region",
  ],
  states: [
    { state: "Remove", moves: "Content fades and slips aside; the row height closes", timing: "180ms; glide (410ms)" },
    { state: "Toast in / out", moves: "Rises 18px from 96%; drops and fades", timing: "glide; 160ms" },
    { state: "Merge", moves: "Count rolls, message crossfades, ring refills, toast nudges", timing: "420ms; 180ms; 280ms" },
    { state: "Countdown", moves: "Ring drains linearly; seconds roll each second", timing: "duration (6000ms)" },
    { state: "Undo", moves: "Rows reopen top to bottom with a glow; the ring becomes a check", timing: "35ms stagger; 900ms glow; 280ms" },
    { state: "Commit failed", moves: "Rows reopen; the toast shows an alert", timing: "glide; 4s" },
    { state: "Reduced motion", moves: "Row height snaps, the toast just appears and disappears, numbers change in place; the timer ring keeps counting", timing: "0ms" },
  ],
  worksWith: [
    { slug: "toast", title: "Toast", note: "For notifications that are not tied to removing rows from a list." },
    { slug: "confirm-morph", title: "Confirm Morph", note: "For one destructive action that should ask first." },
    { slug: "swipe-actions", title: "Swipe Actions", note: "Call ctx.remove from a swipe for touch triage." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Rows sit in a named list. Once removed, a row is marked inert and hidden from assistive technology, so Tab skips it and screen readers stop reading it until it comes back. The toast is a group described by the status text; Undo declares its shortcut through aria-keyshortcuts, and Escape inside the toast ends the window early and saves. The ring and digits are decoration only, and the timer freezes while the toast is pointed at or focused, which gives slower readers the time they need.",
        "A polite status region speaks once per change: Message archived. Command Z or Undo brings it back; then 4 messages archived as the batch grows; 4 messages restored after Undo; or Couldn’t archive message if saving fails. Colour is never the only signal: every state shows a ring, a check or an alert next to a sentence.",
      ],
    },
    {
      title: "Undo Toast or Toast",
      paragraphs: ["Toast is the general notification stack for anything that happened. Undo Toast owns the list as well as the toast: it keeps removed rows in place so they can come back, batches removals, and commits them only when the window closes. Use Toast with an action button for a one-off undo that is not about list rows."],
    },
  ],
  whenToUse: ["Reversible removals in a list (archive, delete to trash, remove, mark done) where a confirmation dialog would slow people down."],
  whenNotToUse: [
    "Irreversible destruction such as deleting a project: use [Confirm Morph](/docs/confirm-morph) so the consequence is stated first.",
    "General notifications: use [Toast](/docs/toast).",
    "Very long lists rendered all at once: render only the visible rows and call remove on the ref handle instead.",
  ],
};

export default meta;
