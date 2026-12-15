import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroller",
  title: "Scroller",
  description: "A scroll area whose edges fade out where there is more to see: vertical, horizontal or both, with optional arrow buttons that page on click and glide while held, and optional thin overlay scrollbars you can drag, while scrolling stays native.",
  section: "Components",
  category: "Data display",
  usedFor: ["Run logs and transcripts in a fixed-height panel", "A row of prompt suggestions or filter chips", "Wide tables that scroll both ways inside a card", "Sidebars and lists in a modal"],
  examples: [
    { title: "Scroller", controls: ["Fade", "Off · 16px · 32px · 56px", "Scrollbar", "Show · Hide", "Buttons", "On · Off"], registry: ["scroller"] },
    { title: "Both directions", controls: [], registry: ["scroller"] },
    { title: "Overlay scrollbars", controls: ["Scrollbars", "While scrolling · Always"], registry: ["scroller"] }
  ],
  registry: ["scroller"],
  props: [
    {
      rows: [
        { name: "orientation", type: "\"vertical\" | \"horizontal\" | \"both\"", default: "\"vertical\"", description: "Which way it scrolls; the other axis is clipped unless \"both\"." },
        { name: "fade", type: "number", default: "32", description: "Length of the edge fade in px; 0 turns it off." },
        { name: "buttons", type: "boolean", default: "false", description: "Arrow buttons on edges with more to see: a click pages 80% of the view, a press held 300ms glides. An edge with a button keeps a clear 34px gutter under it before its fade, so the button never covers a readable value." },
        { name: "hideScrollbar", type: "boolean", default: "false", description: "Hides the scrollbar; the fade and buttons still show there is more." },
        { name: "overlayScrollbars", type: "boolean | \"always\"", default: "false", description: "Thin scrollbars drawn over the content instead of the platform's. They show while scrolling or hovering and fade hideDelay ms after; \"always\" keeps them while the content overflows. Drag a thumb, or press the track to page 90% of the view." },
        { name: "hideDelay", type: "number", default: "900", description: "How long overlay scrollbars linger after scrolling stops, in ms." },
        { name: "wheelToHorizontal", type: "boolean", default: "false", description: "A vertical mouse wheel scrolls a horizontal scroller sideways while there is room, then hands the wheel back to the page." },
        { name: "label", type: "string", description: "Names the scroll region (it is a Tab stop while the content overflows)." },
        { name: "onEdgesChange", type: "(edges: { top, bottom, left, right }) => void", description: "An edge gained or lost hidden content, e.g. to load more at the bottom." },
        { name: "className", type: "string", description: "The frame: give it a height (h-64, max-h-80), a border or a radius." },
        { name: "viewportClassName", type: "string", description: "The scrolling element: padding, a flex row of chips." },
        { name: "ref", type: "Ref<HTMLDivElement>", description: "The scrolling element, to scroll it from your code." }
      ]
    }
  ],
  handles: [
    "Measures which edges have hidden content on scroll and whenever the viewport or a child changes size (images loading, rows added), so it works without scroll-driven animations.",
    "Eases each edge's fade in and out on its own; in a both-ways area the two fades intersect at the corners.",
    "Becomes a named, focusable region only while the content overflows, so keyboard users can scroll it with the arrows, Page Up/Down, Home and End.",
    "Shows only the buttons for edges with more to see; they are pointer controls, not Tab stops, and named for assistive tech.",
    "Pages smoothly on click, glides at 600px a second while held, and stops when released or the pointer leaves.",
    "Understands right-to-left scrolling for the left and right edges, the overlay thumb and the sideways wheel included.",
    "Overlay scrollbars: the thumb is sized and placed straight in the DOM on each scroll frame, so scrolling never re-renders; it thickens under a fine pointer, snap points pause while you drag it, and it appears or hides as content grows or shrinks.",
    "Touch keeps native momentum; the overlay thumbs only show while scrolling."
  ],
  states: [
    { state: "First render", moves: "No fade until it has measured (one frame)", timing: "none" },
    { state: "More content appears on an edge", moves: "That edge fades out over `fade` px", timing: "120ms, ease out" },
    { state: "Scrolled to an edge", moves: "Its fade eases back to none and its button fades away", timing: "120ms, ease out" },
    { state: "Button click", moves: "Smooth scroll by 80% of the view", timing: "browser smooth scroll" },
    { state: "Overlay scrollbars", moves: "Fade in while scrolling or hovering, out hideDelay after; the thumb widens from 60% on hover", timing: "180ms in and out, 120ms widen" },
    { state: "Reduced motion", moves: "Fades and scrollbars switch at once; paging jumps", timing: "none" }
  ],
  worksWith: [
    { slug: "data-table", title: "Data table", note: "Alternative: sorting, selection and virtualisation for big tables." },
    { slug: "filter-chips", title: "Filter chips", note: "Pairs with it: a horizontal row of chips that does not wrap." },
    { slug: "scroll-progress", title: "Scroll progress", note: "Pairs with it: how far through a long reading area you are." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Overlay tracks and thumbs are hidden from assistive tech: they repeat what native scrolling and the keyboard already do, and the native scroll position stays the real control.",
        "While the content overflows, the viewport is role=\"region\" with your label and tabIndex 0 (axe's scrollable-region-focusable), and the frame shows the focus ring outside the fade. The fade is decoration on top of content that is all still in the page: nothing is hidden from assistive tech. The arrow buttons duplicate what the keyboard already does in the region, so they are left out of the Tab order."
      ]
    },
    {
      title: "Scroller or su-scroll-fade-x",
      paragraphs: [
        "The kit's core CSS has a one-class horizontal fade, su-scroll-fade-x, driven by a scroll timeline: zero JavaScript, but only in browsers with scroll-driven animations and only sideways. Scroller measures in script, so it fades every edge in every browser, adds buttons, and tells you which edges are hidden."
      ]
    }
  ],
  whenToUse: ["A fixed-height area whose content can be longer than it: logs, lists, transcripts, a chip row."],
  whenNotToUse: ["The whole page: let the window scroll.", "Thousands of rows: use the [Data table](/docs/data-table) with virtualisation."]
};

export default meta;
