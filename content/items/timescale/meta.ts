import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "timescale",
  title: "Timescale",
  description:
    "Milestones on a ruler: every period is a tick on a dashed rail with its label and an optional second label, and the periods that hold a story widen into a column of content. Horizontal, it scrolls sideways under a fixed heading column with edge fades, pans with a mouse drag, pages with the arrow keys and can sweep to the latest period on first sight; vertical, it runs down a rail on the left.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A company, studio or product history on an About page, year by year with the eventful years opened up",
    "A personal timeline on a portfolio, with an age row beside the years",
    "A plan by week or by quarter, with the current period marked",
  ],
  examples: [
    { title: "Timescale", controls: [], registry: ["timescale"] },
    { title: "Vertical training plan", controls: [], registry: ["timescale"] },
  ],
  registry: ["timescale"],
  props: [
    {
      rows: [
        { name: "marks", type: "{ id: string; label: ReactNode; sub?: ReactNode; content?: ReactNode }[]", description: "One entry per period, in order. Leave quiet periods without content: they stay narrow ticks that keep the scale honest." },
        { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "Sideways under a heading column, or down a rail on the left." },
        { name: "heading", type: "{ label: ReactNode; sub?: ReactNode }", description: "Names of the label rows, shown in the heading column (for example Year and Age). Decorative; hidden from screen readers." },
        { name: "current", type: "string", description: "Id of the period that is now. Its tick is longer and in the primary colour, its labels darker, and it carries aria-current=\"date\"." },
        { name: "start", type: '"start" | "end" | string', default: '"end"', description: "Horizontal: where the rail rests, at the first period, the latest, or a mark id (placed a third of the way in)." },
        { name: "intro", type: "boolean", default: "true", description: "Horizontal: when the rail first comes into view, sweep from the first period to start. Any scroll, key, wheel or press stops it; reduced motion skips it." },
        { name: "label", type: "string", description: "Accessible name of the scale, e.g. \"Studio history, 2011 to 2026\"." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style." },
      ],
    },
  ],
  handles: [
    "The horizontal rail is one Tab stop: ArrowLeft and ArrowRight step one period, PageUp and PageDown a screenful, Home and End go to the ends (mirrored right to left)",
    "A mouse drag pans the rail, with a 4px slop so clicks on links inside still work and the click that ends a drag is dropped",
    "Touch, trackpads and wheels keep the platform's own scrolling and momentum",
    "Edge fades appear only where there is more to see, and follow the scroll position",
    "The first-sight sweep waits until the rail is on screen, and runs once",
    "Periods without content are hidden from screen readers, so the list reads as the milestones with their dates",
    "Content columns shrink to fit a phone instead of overflowing it",
  ],
  states: [
    { state: "Intro", moves: "Rail glides from the first period to the latest", timing: "240ms hold, then a native smooth scroll" },
    { state: "Pan", moves: "Rail follows the mouse 1:1, cursor grabbing", timing: "live" },
    { state: "Keyboard", moves: "Rail glides one period or one screen", timing: "native smooth scroll" },
    { state: "Reduced motion", moves: "Starts at rest position, keys jump without gliding", timing: "instant" },
  ],
  worksWith: [
    { slug: "changelog-timeline", title: "Changelog Timeline", note: "Release notes with entries, tags and dates." },
    { slug: "record-timeline", title: "Record Timeline", note: "An activity history for one record." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The horizontal scale is a focusable region named by label, so keyboard users can scroll it without a mouse; links inside content are reached with Tab and scroll themselves into view. The scale is an ordered list of the periods that have content, plus the current period; the rail, ticks and heading are decorative.",
        "Write content as you would for a list item: a short heading line and a sentence or a few bullets. Long content makes a column very tall on a phone.",
      ],
    },
  ],
  whenToUse: ["A span of time where the gaps matter as much as the events: the scale shows how long things took."],
  whenNotToUse: [
    "A feed of dated events with no fixed scale: use [Changelog Timeline](/docs/changelog-timeline) or [Record Timeline](/docs/record-timeline).",
    "Picking a value on a scale: use [Ruler Slider](/docs/ruler-slider).",
  ],
};

export default meta;
