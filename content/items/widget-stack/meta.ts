import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "widget-stack",
  title: "Widget Stack",
  description:
    "Several small cards kept in the space of one. They roll through a vertical page flip: the card on top tips back and rises out while the next swings up from below on a light spring. Swipe it up or down and the card follows the finger and leans; let go past a short pull or with a flick and it turns. Dots beside it jump to any card, arrow keys page it when focused, and it can advance on its own until someone touches it.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Home and dashboard screens with more glanceable cards than room",
    "A sidebar that rotates through a few headline numbers",
    "Status tiles in a kiosk or a wall display",
    "Onboarding tips shown one at a time in a corner",
  ],
  examples: [
    { title: "Widget Stack", controls: ["Rotation", "Advance on its own"], registry: ["widget-stack"] },
    { title: "Run stats in a sidebar", controls: [], registry: ["widget-stack"] },
  ],
  registry: ["widget-stack"],
  props: [
    {
      title: "WidgetStack",
      rows: [
        { name: "items", type: "{ id, label, content }[]", description: "The cards, in order. label names the dot (\"Show Tide\") and the slide (\"2 of 4, Tide\"); content fills the frame edge to edge." },
        { name: "index / defaultIndex", type: "number", default: "0", description: "The card on top, controlled or not. Out-of-range values wrap." },
        { name: "onIndexChange", type: "(index) => void", description: "Called for every turn, whatever caused it." },
        { name: "autoAdvance", type: "boolean", default: "true", description: "Turns to the next card every interval. Holds while the pointer rests on the cards, off screen or in a background tab, and stops for good on a swipe, a key, a dot or focus moving in. A pause button sits under the dots while it is on. With reduced motion it starts paused." },
        { name: "interval", type: "number", default: "5000", description: "Milliseconds per card while advancing." },
        { name: "angle", type: "number", default: "70", description: "Degrees a card tips as it rolls. Lower it for wide, short frames." },
        { name: "dots", type: "boolean", default: "true", description: "Shows the dots and the pause button. Hidden for a single card." },
        { name: "label", type: "string", default: '"Widgets"', description: "Accessible name of the stack." },
        { name: "frameClassName", type: "string", description: "Size and corners of the card frame (default 300 × 168, 24px corners). Cards inherit the corners." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer row." },
      ],
    },
  ],
  handles: [
    "A turn started while the last one is still rolling picks the new card up where it is; a swipe on a card mid-roll settles it first, so it never jumps under the finger",
    "Up and down are distinct: swiping up or pressing the down arrow brings the next card from below, swiping down brings the previous one from above, and the list wraps at both ends",
    "Horizontal page scrolling still works over the card on touch screens; vertical drags belong to the stack",
    "When a card leaves with focus inside it (a button on a card), focus moves to the stack instead of being lost",
  ],
  states: [
    { state: "Turn", moves: "The new card rises from 38% below, tipped back, and settles with a small overshoot while the old one tips the other way and fades", timing: "spring (stiffness 300, damping 24), about 600ms; leaving 55% of it" },
    { state: "Drag", moves: "The card follows the finger with a rubber band and leans by up to half the angle", timing: "live" },
    { state: "Snap back", moves: "A short pull springs back to rest", timing: "same spring" },
    { state: "Dot", moves: "The current dot fills", timing: "200ms" },
    { state: "Reduced motion", moves: "Cards swap with a short fade and do not lean; rotation starts paused", timing: "120ms" },
  ],
  worksWith: [
    { slug: "carousel", title: "Carousel", note: "Sideways slides with room for more than a glance." },
    { slug: "metric-ticker", title: "Metric Ticker", note: "Every live number in one row, when they should be read together." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The card frame is one Tab stop: the down arrow and Page Down turn to the next card, the up arrow and Page Up to the previous one, Home and End to the ends. The dots and the pause button follow in Tab order and are ordinary buttons.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The stack is a carousel region; the card on top is a slide named \"2 of 4, Tide\", and the frame is a polite live region only while rotation is off, so a rotating stack never talks over the page. The dot of the card on top carries aria-current.",
        "Rotation pauses while the pointer rests on the cards and stops once focus enters the cards or the dots, which meets the pause rule for moving content. The pause button toggles it and does not count as focus entering, so Play works from the keyboard and the mouse alike.",
      ],
    },
  ],
  whenToUse: [
    "A handful of glanceable cards of the same size that people check now and then, not compare side by side.",
  ],
  whenNotToUse: [
    "Numbers people need to compare at once: show them in one row with [Metric Ticker](/docs/metric-ticker).",
    "Long or rich content such as photos or articles: a [Carousel](/docs/carousel) gives each slide more room and sideways paging.",
  ],
};

export default meta;
