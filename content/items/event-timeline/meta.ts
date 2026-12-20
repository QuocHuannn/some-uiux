import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "event-timeline",
  title: "Event Timeline",
  description:
    "Dated events as cards on a track: the one in focus sits full size on the centre line, its neighbours smaller and veiled. Drag or flick and it coasts onto an event, swipe sideways on a trackpad, click a side card or use the arrow keys. Year numerals drift behind at half speed, ticks mark the gaps and cables fan to the nearest cards.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A company or product story on an about page: launches, hires, moves, milestones",
    "A changelog or release history told as moments rather than a list",
    "A personal or project retrospective where each step has a picture and a figure",
  ],
  examples: [
    { title: "Event timeline", controls: [], registry: ["event-timeline"] },
    { title: "Controlled, ruler only", controls: [], registry: ["event-timeline", "button"] },
  ],
  registry: ["event-timeline"],
  props: [
    {
      rows: [
        { name: "events", type: "{ id; date; title; media?; meta? }[]", description: "In date order. `date` is an ISO string or a Date, read in UTC; `media` is a non-interactive picture, `meta` a footer line." },
        { name: "value / defaultValue", type: "string", description: "Id of the focused event, controlled or not. Default: the first. An unknown id falls back to the first." },
        { name: "onValueChange", type: "(id: string) => void", description: "Called as focus moves, while dragging too." },
        { name: "itemWidth", type: "number", default: "320", description: "Card width at full size. On stages under 640px the card takes 58% of the width, else at most 36%." },
        { name: "height", type: "number", default: "520", description: "Stage height in px; the year numerals scale with it." },
        { name: "years / ruler / cables", type: "boolean", default: "true", description: "The drifting year numerals, the tick groups between cards and the lines from the centre line." },
        { name: "formatDate / formatYear", type: "(date: Date) => string", description: "Card date (default \"Mar 4 ’26\") and year numerals (default \"’26\")." },
        { name: "aria-label", type: "string", default: "\"Timeline\"", description: "Name of the region." },
      ],
    },
  ],
  handles: [
    "One spring drives a single track position, written to every card, cable, tick group and numeral in one pass, so nothing drifts out of step and React never re-renders per frame",
    "A flick projects ahead by its speed (at most four events) and the track coasts onto the nearest event with the release speed carried into the spring",
    "Past either end the track gives at a third of the drag and springs back",
    "Drags survive a fast first move and a release outside the window; the click that ends a drag never selects the card under it; a tap on a moving track settles it",
    "Sideways wheel and trackpad swipes move it, the vertical wheel scrolls the page, and vertical swipes on a phone stay with the page",
    "Right to left, time runs leftwards and the arrow keys follow the visual direction",
  ],
  states: [
    { state: "Drag", moves: "Track follows the hand; focus follows the nearest card", timing: "live" },
    { state: "Release / click / key", moves: "Glides onto an event", timing: "spring" },
    { state: "Past the ends", moves: "Rubber band at 30%", timing: "live" },
    { state: "Focus change", moves: "Neighbours shrink to 72% under a 40% veil", timing: "with the track" },
    { state: "Reduced motion", moves: "Jumps to the event; no glide", timing: "instant" },
  ],
  worksWith: [
    { slug: "timescale", title: "Timescale", note: "Milestones on a ruler with long periods and labels." },
    { slug: "cylinder-carousel", title: "Cylinder Carousel", note: "A looping showcase without dates." },
    { slug: "milestone-unlocked", title: "Milestone Unlocked", note: "Celebrate a new event when it lands." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stage is a labelled region with a short hint. Each card is a button named by its date and title; only the focused one is in the tab order and carries aria-current=\"step\". Arrow keys move one event and keep focus on the new card, Home and End jump to the ends. The numerals, ticks and cables are decorative and hidden from assistive tech. With reduced motion every move lands at once.",
      ],
    },
  ],
  whenToUse: ["A handful to a few dozen dated moments, each worth a card, told in order."],
  whenNotToUse: [
    "Activity on one record (emails, calls, notes): use [Record Timeline](/docs/record-timeline).",
    "Years of periods on a scale: use [Timescale](/docs/timescale).",
  ],
};

export default meta;
