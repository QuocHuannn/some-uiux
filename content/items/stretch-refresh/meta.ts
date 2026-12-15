import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stretch-refresh",
  title: "Stretch Refresh",
  description: "A scrolling list with pull-to-refresh. Drag it down from the top, by finger or with the mouse, and a short line grows from the centre of the gap that opens; when it reaches full width it takes the primary colour, which means letting go will refresh. The line then runs while the work happens, the result takes its place, and new rows slide in at the top. The footer button runs the same refresh from the keyboard.",
  section: "Components",
  category: "Data display",
  usedFor: ["Sensor, order or job lists where new entries land on top", "Inbox and notification panels on touch screens", "Sidebars that should check for news without a page reload"],
  examples: [
    { title: "Stretch Refresh", controls: ["Next refresh", "New readings Nothing new Fails", "Feed", "Start over"], registry: ["stretch-refresh", "segmented-control", "button"] },
    { title: "Sidebar queue", controls: [], registry: ["stretch-refresh"] },
    { title: "Edge cases", controls: ["Case", "Empty list Slow refresh Long text"], registry: ["stretch-refresh", "segmented-control"] },
  ],
  registry: ["stretch-refresh"],
  props: [
    {
      rows: [
        { name: "title", type: "string", description: "Panel heading; it also names the scrolling region." },
        { name: "subtitle", type: "string", description: "A line under the heading, such as when the list was last checked. Each new value rises in." },
        { name: "items / getKey / renderItem", type: "readonly T[] / (item) => string / (item) => ReactNode", description: "The rows, a stable key for each and how to draw one. Rows added after the first render slide in." },
        { name: "onRefresh", type: "() => Promise<string | void>", description: "Called on a release past the release point or a press of the footer button. Put new rows into items before the promise settles; the string it resolves with is shown and announced." },
        { name: "threshold", type: "number", default: "64", description: "How far, in px after resistance, the list has to come down before letting go refreshes." },
        { name: "empty", type: "ReactNode", default: '"Nothing here yet"', description: "Shown in place of the rows when items is empty. The list can still be pulled." },
        { name: "refreshLabel", type: "string", default: '"Check for updates"', description: "Text of the footer button." },
        { name: "doneLabel", type: "string", default: '"Nothing new"', description: "Result when onRefresh resolves with nothing." },
        { name: "errorLabel", type: "string", default: '"Couldn\'t refresh"', description: "Result when onRefresh rejects, in the destructive colour." },
        { name: "pullHint / releaseHint / refreshingLabel", type: "string", default: '"Pull the list down to refresh" / "Release to refresh" / "Refreshing…"', description: "Footer line at rest, once letting go would refresh, and while refreshing (that one is also announced)." },
        { name: "className", type: "string", description: "On the root, a flex column with min-height 0: give it a parent with a height." },
      ],
    },
  ],
  handles: [
    "Touch pulls use native listeners and take over only when the list is at the top and the finger moves down more than 4px, so ordinary scrolling never turns into a pull",
    "A mouse or pen drag that starts with the list at the top pulls after 6px, captures the pointer and does not count as a click on the row under it",
    "The offset follows the kit rubber band (limit 140px), so the default threshold of 64px needs about 70px of hand travel and more gets harder",
    "The line grows from the centre in step with the pull and turns primary exactly at the threshold; the footer reads Release to refresh at the same moment",
    "The pull writes the row offset and line width straight to the DOM; React renders only when the release point is crossed",
    "While refreshing the rows wait 44px down and the line runs; the result shows for 1.4s, then the rows glide back up",
    "A second refresh while one runs is ignored, and a result arriving after unmount is dropped",
  ],
  states: [
    { state: "Idle", moves: "List at rest; footer hint and button", timing: "-" },
    { state: "Pulling", moves: "Rows follow the pull with resistance; the line grows from the centre", timing: "direct" },
    { state: "Armed", moves: "Line full width and primary; footer reads Release to refresh", timing: "150ms colour" },
    { state: "Refreshing", moves: "Rows held 44px down; a short segment runs along the line; button shows a spinner", timing: "900ms loop" },
    { state: "Result", moves: "Result text in the gap; new rows slide in; the rows glide back after it", timing: "1.4s, 360ms glide" },
    { state: "Failed", moves: "Same as result, in the destructive colour", timing: "1.4s" },
    { state: "Reduced motion", moves: "No glides or running segment: rows jump into place and the line stays full while refreshing", timing: "0ms" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "The footer button is the kit Button with its loading state." },
    { slug: "skeleton", title: "Skeleton", note: "For the very first load, before there are rows to pull." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The footer button gives keyboard and switch users the same refresh as the gesture; while it runs the button shows a spinner, ignores presses and sets aria-busy, and the list sets aria-busy too.",
        "The scrolling area is a focusable region named by the title, so it can be scrolled with the arrow keys. A polite status says Refreshing once and then the result.",
      ],
    },
  ],
  whenToUse: ["A list where new entries arrive at the top and people expect to pull for them, especially on touch screens."],
  whenNotToUse: [
    "Lists that update on their own in real time: show the new rows as they come.",
    "Long histories that need paging: use pagination or load more at the bottom.",
  ],
};

export default meta;
