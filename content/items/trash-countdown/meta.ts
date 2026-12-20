import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "trash-countdown",
  title: "Trash Countdown",
  description:
    "A soft-delete trash that makes \"forever\" visible: each item says how long it has before it is deleted for good, with a draining line, soonest first, and items close to the end are called out. Restore is one press and says where the item went. Empty trash asks for the item count to be typed, names anything deleted in the last day, and clears what was typed if new items arrive meanwhile.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: ["File managers and drives", "Mail, notes and project tools with a recycle bin", "Admin consoles where deleted records are kept for a while"],
  examples: [
    { title: "Trash Countdown", controls: ["Server", "Succeeds Fails", "Trash", "Delete another file"], registry: ["trash-countdown"] },
    { title: "Short retention", controls: [], registry: ["trash-countdown"] },
  ],
  registry: ["trash-countdown"],
  props: [
    {
      title: "TrashCountdown",
      rows: [
        { name: "items", type: "TrashItem[]", default: "required", description: "id, name, deletedAt (Date, ms or ISO), location (where Restore puts it), icon." },
        { name: "retentionDays / soonDays", type: "number", default: "30 / 3", description: "Days kept before the purge; items with fewer days left are called out." },
        { name: "recentFor", type: "number (ms)", default: "one day", description: "Items deleted this recently are named before emptying." },
        { name: "onRestore / onEmpty", type: "(id) => unknown / (ids) => unknown", default: "required", description: "Promises show progress; a rejection keeps the row or the confirmation and says so." },
        { name: "announce / messages", type: "boolean / Partial<TrashMessages>", default: "true / -", description: "Speak restores, deletes and failures; every string." },
      ],
    },
    { title: "Helper", rows: [{ name: "purgeIn(deletedAt, now, retentionDays)", type: "{ left, fraction }", description: "Time left and the share of the period left. Unreadable dates count as due now." }] },
  ],
  handles: [
    "Soonest purge first, with the time left in words and a line that drains over the retention period; items within soonDays are amber and counted in a banner.",
    "Restore shows progress on its row; when it succeeds the row collapses, the result says where the item went, and focus moves to the next row's Restore (or the previous one, or the heading), whether your handler drops the item before or after it settles.",
    "Empty trash opens in place: the count in words, the items deleted in the last day by name, and the number to type. Delete forever stays focusable while locked and pressing it moves focus to the field.",
    "New items arriving while confirming clear what was typed and say how many arrived, so the number confirmed is the number deleted.",
    "Escape anywhere in the confirmation cancels and returns focus to Empty trash; after emptying, focus stays on that button.",
    "Times are read after mount and every minute; a clock behind the deletion time never shows more than the full period.",
  ],
  states: [
    { state: "First render", moves: "Rows in the given order, no times", timing: "none" },
    { state: "Confirm", moves: "The confirmation folds open", timing: "200ms" },
    { state: "Restored", moves: "The row collapses", timing: "200ms" },
    { state: "Reduced motion", moves: "Fold and rows switch at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "undo-toast", title: "Undo Toast", note: "The moment of deletion, before an item reaches the trash." },
    { slug: "bulk-scope-confirm", title: "Bulk Scope Confirm", note: "Read back a bulk delete before it runs." },
  ],
  notes: [{ title: "The server purges", paragraphs: ["The countdown shows your retention rule; the purge itself runs on your server. Pass the same retentionDays the server uses."] }],
  whenToUse: ["Any list of soft-deleted things that will be removed for good later."],
  whenNotToUse: ["An undo right after deleting: use [Undo Toast](/docs/undo-toast)."],
};

export default meta;
