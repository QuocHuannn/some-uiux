import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "black-hole",
  title: "Black Hole",
  description:
    "A remove-and-undo transition for lists and grids. The chosen items break into small tiles that wind down into a pinpoint singularity, nearest tiles first so each item stretches into an arm, while the items around it lean in. The hole caves in with a single faint ripple; undo opens it again and the tiles spin back out into place.",
  section: "Components",
  category: "Effects",
  usedFor: ["Moving a few selected files, cards or rows to the bin, with Undo", "Emptying a tray or clearing a batch with a sense of finality"],
  examples: [{ title: "Black Hole", controls: [], registry: ["black-hole", "button"] }],
  registry: ["black-hole"],
  props: [
    {
      title: "BlackHole",
      rows: [
        { name: "children", type: "ReactNode", description: "The list or grid that holds the items. Only the wrapper is drawn over; the items stay in your markup." },
        { name: "ref", type: "Ref<BlackHoleRef>", description: "Gives you vanish and restore." },
        { name: "className / style", type: "string / CSSProperties", description: "On the wrapper." },
      ],
    },
    {
      title: "BlackHoleRef",
      rows: [
        { name: "vanish", type: "(targets: Element[], options?) => Promise<void>", description: "Sends the elements into the hole. When the promise settles they are still in the DOM but invisible: drop them from state then, so the list can close up." },
        { name: "restore", type: "(targets: Element[], options?) => Promise<void>", description: "The reverse trip. Run it from useLayoutEffect once the items render again: they turn invisible before the browser paints, then fly home. A call made during a run waits for it." },
      ],
    },
    {
      title: "BlackHoleRunOptions",
      rows: [
        { name: "center", type: "{ x, y } | Element", default: "the middle of the items", description: "A viewport point for the singularity, or an element whose centre it takes (the delete button, say)." },
        { name: "duration", type: "number", default: "1.1", description: "Seconds. restore runs at 85% of it." },
      ],
    },
  ],
  handles: [
    "Cuts each item into tiles that are copies of it, each clipped to its piece, so text, borders, icons and images all fly; nothing is painted to a canvas",
    "Starts each tile later the farther it is from the hole, so the near edge leads and an item stretches into a spiral arm",
    "Leans the item's neighbours toward the hole with the translate property, so their own transforms and layout animations are left alone",
    "Hides the real items with visibility for as long as the run takes and after it, and removes every copy when it ends",
    "Queues runs, so an undo pressed during a removal waits its turn",
    "Skips the effect in a hidden tab or when the wrapper is off screen; reduced motion fades items in 200ms instead",
  ],
  states: [
    { state: "Vanish", moves: "The hole opens with an overshoot, tiles spiral in, neighbours lean, the hole caves in with one ripple", timing: "1.1s" },
    { state: "Restore", moves: "The hole opens and the tiles spiral back out into place", timing: "about 0.95s" },
    { state: "Reduced motion", moves: "Items fade out or in", timing: "200ms" },
  ],
  worksWith: [
    { slug: "undo-toast", title: "Undo Toast", note: "Says what was removed and offers Undo." },
    { slug: "swipe-actions", title: "Swipe Actions", note: "A row action for removing one item at a time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The copies live in an overlay hidden from assistive technology and exist only while a run lasts; the effect itself says nothing. Announce the result yourself in a live region (\"2 memos moved to the bin\") with an Undo button.",
        "Before removing an item that holds focus, move focus to a stable element, such as the list, and keep the delete button focusable while a run lasts (aria-disabled) so a second press does nothing and focus is never lost.",
      ],
    },
  ],
  whenToUse: ["A few picked items go to the bin or an archive, an Undo is on hand, and the removal deserves a little theatre."],
  whenNotToUse: ["Frequent single removals, such as a tag chip: a quick collapse is kinder.", "Irreversible actions: spectacle does not replace asking first; use [Confirm Popover](/docs/confirm-popover)."],
};

export default meta;
