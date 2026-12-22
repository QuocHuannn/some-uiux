import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "storage-sweep",
  title: "Storage Sweep",
  description:
    "What fills a disk, a plan or a mailbox, drawn as a map of small blocks with one row for each kind of thing. Rows that can go have a checkbox. Clear sends the ticked ones to your backend; when the sizes really shrink, their blocks crumble out of the map, the rest closes the gap and the figures count down.",
  section: "Components",
  category: "Data display",
  usedFor: ["A desktop app's storage settings, with caches and leftovers to clear", "A plan or workspace that is close to its limit", "A mailbox, a photo library or a build server that needs room"],
  examples: [
    { title: "Storage Sweep", controls: [], registry: ["storage-sweep"] },
    { title: "A mailbox near its limit", controls: [], registry: ["storage-sweep"] },
  ],
  registry: ["storage-sweep"],
  props: [
    {
      rows: [
        { name: "items", type: "{ id, label, size, detail?, clearable?, color? }[]", default: "required", description: "What takes up room, in the order of the map. clearable gives a row its checkbox." },
        { name: "capacity", type: "number", default: "required", description: "All the room there is, in the same unit as the sizes." },
        { name: "title", type: "string", default: '"Storage"', description: "Heading, and the name of the card for screen readers." },
        { name: "unit / format", type: "string / (size) => string", default: '"GB" / one decimal and the unit', description: "How a size reads. format replaces both." },
        { name: "onClear", type: "(ids) => void | Promise<void>", description: "Clears the ticked ids. Show the result by handing in new items, also for the part that went before a failure. A thrown error's message is shown on the card; an AbortError ends it quietly." },
        { name: "onRescan", type: "() => void | Promise<void>", description: "Adds Rescan. A light runs over the map until the promise settles." },
        { name: "defaultSelected", type: "string[]", default: "everything clearable", description: "What is ticked at first." },
        { name: "labels", type: "Partial<StorageSweepLabels>", default: "English", description: "Every word on the card, for another language." },
        { name: "className", type: "string", description: "Classes for the card." },
      ],
    },
  ],
  handles: [
    "Moves the map only when the data changes: a clear that fails leaves every block where it was.",
    "Gives anything above zero at least one block, so a small item can still be found.",
    "Keeps each item's colour when others go.",
    "Shows how much will be free after clearing, before you press, also for a plan that is over its limit.",
  ],
  states: [
    { state: "Cleared", moves: "Blocks fall out of the map and fade, then the rest slides together", timing: "620ms fall, 420ms close" },
    { state: "New items", moves: "Blocks grow in from the start of the map", timing: "240ms each, 260ms spread" },
    { state: "Point at a row or the map", moves: "Its blocks stay, the others fade", timing: "instant" },
    { state: "Rescan", moves: "A light crosses the map until the scan ends", timing: "1.5s a pass" },
    { state: "Reduced motion", moves: "The map and the figures are at the new state at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "usage-meter", title: "Usage Meter", note: "Credits and limits with nothing to clear." },
    { slug: "category-bar", title: "Category Bar", note: "The same split as one plain bar." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The map is decoration: every size is in the list beside its name, and a clearable row is a labelled native checkbox. Clear keeps the focus while it works and after. The amount cleared is announced, and a failure is an alert.",
      ],
    },
  ],
  whenToUse: ["Some of what takes up room can go without a loss.", "People should see what they get back before they press."],
  whenNotToUse: ["Files to look through one by one: use a list or [Media Library](/docs/media-library).", "Deleting things that cannot come back: ask first with [Delete Account](/docs/delete-account) as a model."],
};

export default meta;
