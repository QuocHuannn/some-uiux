import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "line-nav",
  title: "Line Nav",
  description:
    "A vertical list of links drawn as a ruler: each entry is a hairline with its label and shorter ticks sit between entries. The line under the pointer, the focused one and the current one grow to full length on a spring and darken with their label. Links or buttons, aria-current on the current entry, arrow keys between entries, and the current entry kept in view inside the nav's own scroll box.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "A calm side nav for a handbook, a settings page or a portfolio, where a full sidebar would be heavy",
    "The steps or sections of one long page, marking the one being read",
    "A short index beside a gallery or a case study, where the list should feel drawn rather than boxed",
  ],
  examples: [
    { title: "Line Nav", controls: [], registry: ["line-nav"] },
    { title: "Follows the article", controls: [], registry: ["line-nav"] },
  ],
  registry: ["line-nav"],
  props: [
    {
      rows: [
        { name: "items", type: "{ id: string; label: string; href?: string }[]", description: "Entries in order. An entry with href renders a link; without one it renders a button." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "Id of the current entry, controlled or uncontrolled. Its line stays long and dark and it carries aria-current." },
        { name: "onValueChange", type: "(id: string) => void", description: "Called when an entry is chosen by click, Enter or Space." },
        { name: "onItemClick", type: "(item, event) => void", description: "Runs on every click before the value changes. Call event.preventDefault() on a link to run your own navigation, for example scrolling a container." },
        { name: "label", type: "string", description: "Accessible name of the nav landmark, e.g. \"Handbook sections\"." },
        { name: "current", type: '"page" | "location" | "step" | "true"', default: '"page"', description: "The aria-current token on the current entry: page for site links, location for sections of one page." },
        { name: "ticks", type: "number", default: "2", description: "Tick lines between two entries. 0 leaves only the entry lines." },
        { name: "scrollIntoView", type: "boolean", default: "true", description: "When the nav itself scrolls (give it a max height), keep the current entry centred in it. The page never scrolls." },
        { name: "className / style", type: "string / CSSProperties", description: "The nav's class and style." },
      ],
    },
  ],
  handles: [
    "Hover, keyboard focus and the current entry grow the line the same way, so keyboard users see the same mark as pointer users",
    "The line scales as a transform on the kit's glide spring curve, so it can be caught and reversed mid-way when the pointer moves on",
    "ArrowUp, ArrowDown, Home and End move focus between entries; Tab still reaches each one",
    "Every entry is 28px tall for the pointer even though the list keeps a tight 9px rhythm of lines",
    "Long labels truncate on one line instead of pushing the layout wider",
    "Only the nav's own scroll box follows the current entry, so a page with several navs never jumps",
  ],
  states: [
    { state: "Rest", moves: "Short pale line, muted label", timing: "-" },
    { state: "Hover or focus", moves: "Line grows to full length and darkens, label darkens", timing: "410ms glide spring" },
    { state: "Current", moves: "Line stays long and dark, label medium weight", timing: "410ms glide spring" },
    { state: "Reduced motion", moves: "Lines and labels change at once", timing: "instant" },
  ],
  worksWith: [
    { slug: "scroll-spy", title: "Scroll Spy", note: "A full table of contents with nested levels and a sliding indicator." },
    { slug: "toc-progress", title: "TOC Progress", note: "Contents that also show reading progress and time left." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The list is a nav landmark named by label. The current entry carries aria-current, so screen readers announce it as the current page or location; pick the token that matches what the entries point to.",
        "The lines and ticks are decorative and hidden from assistive technology. Focus shows a ring around the entry as well as the grown line.",
      ],
    },
    {
      title: "Following a scrolling page",
      paragraphs: [
        "Line Nav does not watch the page; you set value. The second example measures which step heading has passed the top third of its scroll box, and while a click glides the box to a step it holds the mark on that step instead of the ones it passes.",
      ],
    },
  ],
  whenToUse: ["A short, flat list of places (about 4 to 12) that should look light: one level, short labels."],
  whenNotToUse: [
    "Nested headings or long documentation contents: use [Scroll Spy](/docs/scroll-spy) or [TOC Progress](/docs/toc-progress).",
    "App navigation with icons, counts or groups: use [Sidebar](/docs/sidebar).",
  ],
};

export default meta;
