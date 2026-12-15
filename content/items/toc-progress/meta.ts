import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "toc-progress",
  title: "TOC Progress",
  description:
    "Contents for long articles that double as a progress meter. A hairline track steps sideways with the heading hierarchy, an accent stroke grows along it as the article is read, and a dot sits at the stroke's leading end beside whichever section is open. Picking an entry glides the article to it, and a countdown of minutes remaining sits in the header until it flips to Finished.",
  section: "Components",
  category: "Navigation",
  usedFor: ["The contents column of a long docs page or guide", "An engineering write-up or policy where knowing what is left helps", "A help panel or reader view with its own scroll", "A handbook or changelog with dozens of headings"],
  examples: [
    { title: "TOC Progress", controls: ["Time left", "On Off", "Layout", "Beside Above, folding"], registry: ["toc-progress"] },
    { title: "Folding in a help panel", controls: ["Starts", "Folded Open"], registry: ["toc-progress"] },
    { title: "Very long contents", controls: [], registry: ["toc-progress"] },
    { title: "Page scroll", controls: [], registry: ["toc-progress"] },
  ],
  registry: ["toc-progress"],
  props: [
    {
      rows: [
        { name: "items", type: "TocProgressItem[]", description: "Entries in reading order: { id, label, level? }. id must match a heading's id attribute; level (1–3) picks how far the row and its stretch of track are indented. Required." },
        { name: "scrollContainer", type: "RefObject<HTMLElement> | HTMLElement | null", default: "auto", description: "What scrolls. When omitted, the closest overflow-auto parent of the first heading is used, and the window if there is none." },
        { name: "offset", type: "number", default: "24", description: "A heading is treated as reached once its top is this many px below the scroller's top edge; jumps land headings on the same line. With a sticky bar, use its height plus a little breathing room." },
        { name: "activeId", type: "string", description: "Force the highlighted entry. The stroke and dot still track the real scroll position." },
        { name: "onActiveChange", type: "(id: string) => void", description: "Fires with the id each time the dot arrives at a different entry, including during a jump." },
        { name: "onNavigate", type: "(id: string) => void", description: "Fires when an entry is picked, just before scrolling starts; a good place to write the hash or log the click." },
        { name: "readingTime", type: "number", default: "estimated", description: "Total minutes for the article. Without it the component counts the words of the article that holds the first heading and assumes 230 per minute." },
        { name: "title", type: "string", default: "\"On this page\"", description: "Header text, also used as the landmark's name. An empty string removes the header." },
        { name: "showTimeLeft", type: "boolean", default: "true", description: "Shows the remaining-minutes counter in the header, which ticks over digit by digit and becomes Finished at the end." },
        { name: "label", type: "string", default: "\"On this page\"", description: "Landmark name used when title is empty." },
        { name: "collapsible / defaultCollapsed", type: "boolean / boolean", default: "false / true", description: "Turns the header into a disclosure. Closed, it shows which section is open; picking an entry closes it again. Meant for phones and slim side panels." },
        { name: "maxHeight", type: "number | string", description: "Limits the list's height. The list scrolls on its own to keep the open section visible and never moves the page." },
        { name: "className / style", type: "string / CSSProperties", description: "Applied to the nav. --su-toc-accent overrides the colour of the stroke and the dot; --su-toc-surface sets the halo around the dot (default var(--card)), so match it to whatever background the list sits on." },
      ],
    },
  ],
  handles: [
    "Progress is continuous, not per section: halfway between two headings the stroke is halfway between their rows, and it touches a row at the moment that heading crosses the offset line.",
    "Sections at the bottom that are too short to ever scroll up to the offset line still get their turn: over the final stretch of scrolling the threshold moves down the viewport so each one lights in order, ending on the last.",
    "After a jump to an entry near the end that cannot scroll all the way up, that entry stays highlighted rather than being overtaken by a later one, until the reader scrolls again by any means.",
    "Row heights, the track and the heading offsets are measured again whenever something resizes (the list, the article, the scroller, late fonts), so wrapped entries never put a bend in the wrong place.",
    "After a jump has landed, any scrolling that follows, from a scrollbar drag, find in page, an anchor link or a script, returns control to the scroll position, so the dot never stays frozen on the chosen entry.",
    "Entries are plain anchors, so they work before JavaScript loads, and modified or middle clicks still open the heading in a new tab.",
    "Loading the page halfway down the article puts the dot in the right place immediately instead of animating down from the first entry.",
    "Minutes remaining are worked out from the article's own box, from its top reaching the offset line to its bottom reaching the bottom of the viewport, so the counter is right even when the article is one part of a longer page.",
  ],
  states: [
    { state: "Reading", moves: "Stroke and dot trail the scroll on a spring tuned not to overshoot, so one wheel notch slides rather than snaps", timing: "spring, ~300ms" },
    { state: "New heading", moves: "The open entry goes to full contrast; entries already passed fade a little, later ones stay muted", timing: "240ms colour" },
    { state: "Chosen heading", moves: "The article glides to the entry and the stroke sweeps through each section on the way", timing: "browser smooth scroll" },
    { state: "Time left", moves: "Each changed digit rolls; at the end the counter crossfades to a check and Finished", timing: "odometer, 420ms" },
    { state: "Folding", moves: "The list opens and closes by height without pushing content in a jump; the chevron flips", timing: "180ms" },
    { state: "Reduced motion", moves: "No spring, no smooth scroll and no colour fade: everything moves straight to its new state", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scroll-spy", title: "Scroll Spy", note: "Lighter section highlighting, including a horizontal tab bar." },
    { slug: "scroll-progress", title: "Scroll Progress", note: "Just a progress bar for the whole page." },
    { slug: "scroller", title: "Scroller", note: "Gives the article container faded edges." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Every entry is a link in the normal Tab order. Inside the list, the up and down arrows step between entries and Home or End go to either end. Activating an entry glides the article there and puts focus on that heading without scrolling a second time, so the next Tab press continues inside the section.",
        "In collapsible mode the header is a button exposing aria-expanded; picking an entry closes the list again.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The component renders a nav element named after its header and an ol of anchors pointing at the headings. aria-current=\"location\" marks the open entry, and passed, open and upcoming entries use different text colours, so the state never depends on the graphic.",
        "When a heading has no tabindex it is given -1 before being focused (with preventScroll and no visible ring). The track, stroke and dot live in a single aria-hidden SVG, and the minutes counter is ordinary text that is not pushed to a live region.",
      ],
    },
  ],
  whenToUse: [
    "Long reading with several headings, where people skip between parts and want a sense of how much remains.",
    "Articles shown inside their own scrolling box, like a side drawer, a modal or a reading mode.",
  ],
  whenNotToUse: [
    "Short pages, or a row of section tabs on a phone: [Scroll Spy](/docs/scroll-spy) is simpler.",
    "Only a sense of overall progress is needed: [Scroll Progress](/docs/scroll-progress).",
    "The parts are separate views the reader switches between: use tabs instead.",
  ],
};

export default meta;
