import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "swipe-actions",
  title: "Swipe Actions",
  description: "A list whose rows reveal actions on a horizontal swipe, the way a mail inbox does: the row follows the finger with a rubber band past its last stop, a release or a flick opens or closes it, and a long swipe commits the outermost action. Every row also has a menu with the same actions.",
  section: "Components",
  category: "Actions",
  usedFor: ["Triage an inbox: archive, delete, mark unread", "Snooze or finish tasks", "Approve or dismiss queued requests on a phone", "Any short list people clear quickly"],
  examples: [
    { title: "Swipe Actions", controls: [], registry: ["swipe-actions", "avatar", "button"] },
    { title: "One side, no full swipe", controls: [], registry: ["swipe-actions"] },
  ],
  registry: ["swipe-actions"],
  props: [
    {
      title: "SwipeActions",
      rows: [
        { name: "label", type: "string", description: "Names the list. Required." },
        { name: "children / className", type: "SwipeActionsRow[] / string", description: "The rows; classes on the frame." },
      ],
    },
    {
      title: "SwipeActionsRow",
      rows: [
        { name: "label", type: "string", description: "Names the row in its menu button (More actions for …). Required." },
        { name: "leading / trailing", type: "SwipeAction[]", description: "Actions under the left edge (swipe right) and the right edge (swipe left); the outermost commits on a full swipe." },
        { name: "SwipeAction", type: "{ label, icon, tone?, onSelect, keepRow? }", description: "tone neutral, accent or danger. onSelect runs once the row has left; remove the item there. keepRow springs home instead." },
        { name: "fullSwipe", type: "boolean", default: "true", description: "A long swipe commits the outermost action; off, it only opens the row." },
        { name: "children / className", type: "ReactNode / string", description: "The row's content." },
      ],
    },
  ],
  handles: [
    "A drag is read after 8px: mostly vertical scrolls the page, mostly horizontal takes the row",
    "Past the actions' width the row resists (rubber band); past the commit line the outermost action stretches over the row, with a haptic tick on touch",
    "Release decides by distance or by a flick in the last 80ms; a flick back cancels an armed full swipe",
    "The row springs home or open carrying the release speed, and can be caught mid-flight",
    "One row open at a time; a press elsewhere or Escape closes it; a tap on an open row closes it instead of acting on it",
    "The menu is the accessible path; after a menu action removes a row, focus moves to the next row's menu button",
    "A row the list keeps comes back; a row added later (Undo) folds in",
  ],
  states: [
    { state: "Drag", moves: "The row follows; actions reveal their icon, then their label", timing: "1:1, rubber band past the last stop" },
    { state: "Release", moves: "Springs open or home with the hand's speed", timing: "glide spring" },
    { state: "Commit", moves: "The action covers the row, the row slides out and collapses", timing: "180ms, then 410ms collapse" },
    { state: "Reduced motion", moves: "No slide or collapse: the action runs and the row goes", timing: "0ms" },
  ],
  worksWith: [
    { slug: "swipe-deck", title: "Swipe Deck", note: "One card at a time, thrown left or right to decide." },
    { slug: "menu", title: "Menu", note: "Row actions without a gesture." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every action is in the row's More actions menu, a real button named after the row, so keyboard, switch and screen reader users never need the gesture. The revealed buttons are a pointer shortcut and stay out of the tab order and the accessibility tree. Leading and trailing are the physical left and right edges in both reading directions.",
      ],
    },
  ],
  whenToUse: ["Short lists on touch screens where people act on one row at a time, quickly."],
  whenNotToUse: ["Acting on many rows at once: select them and use an [Action Bar](/docs/action-bar).", "Long, dense tables: put the actions in a [Menu](/docs/menu) per row."],
};

export default meta;
