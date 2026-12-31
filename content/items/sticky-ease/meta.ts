import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sticky-ease",
  title: "Sticky Ease",
  description:
    "Ordinary position: sticky that slows into its stop and eases out of it, where plain sticky halts in one pixel. The layout, the anchors and the scrolling stay the browser's own; a small offset rounds off the stop, played by the browser from the scroll itself.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "A price or summary card beside a long page",
    "Dates, chapters and names that take turns beside a list",
    "A table of contents that should feel calm next to a long read",
  ],
  examples: [
    { title: "Sticky Ease", controls: [], registry: ["sticky-ease", "button"] },
    { title: "Next to plain sticky", controls: ["Distance"], registry: ["sticky-ease", "slider"] },
    { title: "Days of a log", controls: [], registry: ["sticky-ease"] },
  ],
  registry: ["sticky-ease"],
  props: [
    {
      title: "StickyEase",
      rows: [
        { name: "top", type: "number (px)", default: "0", description: "Where it stops, from the top of the view." },
        { name: "bottom", type: "number (px)", description: "Stops at the bottom of the view instead, this far from it. Use one of the two." },
        { name: "distance", type: "number", default: "0.4", description: "Scroll that a stop takes to settle, as a share of the height of the view. Smaller is firmer; a small label wants less than a tall card." },
        { name: "touch", type: "boolean", default: "false", description: "Also on touch screens. There a phone's scroll runs ahead of the page and the offset can tremble, so it is plain sticky unless you ask." },
        { name: "disabled", type: "boolean", default: "false", description: "Plain sticky." },
        { name: "as", type: "\"div\" | \"aside\" | \"nav\" | \"header\" | …", default: "\"div\"", description: "The element to render." },
        { name: "className / style / …props", type: "string / CSSProperties", description: "On the element. A class such as max-sm:static turns sticking off on small screens, and the easing with it." },
      ],
    },
    {
      title: "useStickyEase(ref, options)",
      rows: [
        { name: "ref", type: "RefObject<HTMLElement>", description: "An element that is already position: sticky with a top or a bottom." },
        { name: "options", type: "{ distance, touch, disabled }", description: "The same as above." },
      ],
    },
  ],
  handles: [
    "Depends on the scroll position and on nothing else: wheel, keys, anchor links, find on page and a restored scroll all land in the right place, and stopping halfway is a place to rest like any other.",
    "Where the browser has scroll-driven animations no script runs while the page scrolls. Elsewhere a passive listener writes the same curve from numbers measured beforehand. In a scrolling box that is the element's direct parent, it is measured once when a scroll begins.",
    "Works in the page and inside any scrolling box, for elements that stop at the top or at the bottom.",
    "Shortens itself where there is little room: near the start or the end of the page, or in a parent that is hardly taller.",
    "Without JavaScript, on touch and with reduced motion it is plain sticky, with the same layout.",
  ],
  states: [
    { state: "Before its line", moves: "Scrolls with the page, then starts to slow", timing: "Tied to scroll" },
    { state: "Settling", moves: "Reaches the line shortly after plain sticky would have", timing: "Tied to scroll, 40% of the view" },
    { state: "Stuck", moves: "Nothing", timing: "-" },
    { state: "Let go", moves: "Picks up speed gradually when the parent ends", timing: "Tied to scroll, 40% of the view" },
    { state: "Reduced motion", moves: "Plain sticky", timing: "-" },
  ],
  worksWith: [
    { slug: "scroll-spy", title: "Scroll Spy", note: "The list of sections that a sticky column often holds." },
    { slug: "stacked-sections", title: "Stacked Sections", note: "Whole panes that pin and pile up." },
    { slug: "hide-on-scroll", title: "Hide on Scroll", note: "A header that leaves on the way down." },
  ],
  notes: [
    {
      title: "Setup",
      paragraphs: [
        "It sticks inside its parent, so the parent has to be taller than it is. In a grid or flex row the element is set to align-self: start for you. The offset is written to the CSS translate property: use transform for anything of your own on the same element.",
        "While it settles, the element sits up to a tenth of distance lower than plain sticky. A heading directly above its own text can touch the first line for a moment: give it a background or a smaller distance. An anchor that lands exactly where the element stops finds it that much lower too.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: ["Nothing changes for keyboards and screen readers; it is one ordinary element in reading order. With prefers-reduced-motion the easing is off."],
    },
  ],
  whenToUse: ["Something heavy, such as a card or a large date, sticks next to a long page and the hard stop catches the eye."],
  whenNotToUse: [
    "A site header that is stuck from the first pixel: there is no stop to soften.",
    "Table headers and toolbars: people expect them to stay put exactly. Use plain sticky.",
  ],
};

export default meta;
