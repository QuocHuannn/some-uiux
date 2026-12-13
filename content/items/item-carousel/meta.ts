import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "item-carousel",
  title: "Item Carousel",
  description: "Results an agent found, as a row of cards to swipe or step through: a picture, a name, a line and a price on each, and a button that sends the pick. The next card peeks so the row reads as more, a slow or failed send is shown on the card pressed, and the receipt keeps only the chosen one.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Products, venues or rooms a search agent found", "Templates or themes to start from", "Books, songs or places to pick one of", "A record of the pick in a past turn"],
  examples: [
    { title: "Item Carousel", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["item-carousel"] },
    { title: "Without pictures, chosen", controls: [], registry: ["item-carousel"] },
  ],
  registry: ["item-carousel"],
  props: [
    {
      rows: [
        { name: "itemsrequired", type: "CarouselItem[]", default: "required", description: "{ id, name, subtitle?, price?, image?, imageAlt?, badge?, unavailable? }. Without a picture, or when it fails to load, a card shows its initials." },
        { name: "title / description", type: "ReactNode", description: "The heading (and the carousel's name). The result count sits on the right." },
        { name: "perView / perViewWide", type: "number", default: "1.2 / 2.4", description: "Cards in view, and from 512px of card width (the card measures itself, so it fits a narrow chat column too). A fraction lets the next card peek." },
        { name: "value / defaultValue", type: "string", description: "The chosen item id. With `submitted`, renders the receipt of a past turn." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The pick was sent: the row gives way to the chosen item with its picture and price." },
        { name: "onSubmit", type: "(id: string) => void | Promise<unknown>", description: "Sends the pick at once. A promise keeps that button busy and the others off; a rejection keeps the card open with the reason." },
        { name: "chooseLabel / unavailableLabel / submittedLabel", type: "string", default: '"Choose" / "Unavailable" / "Chose"', description: "The buttons (named \"Choose Harbour loft\" for screen readers), the label of an item that cannot be picked, and the receipt line." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Browsable, without buttons." },
      ],
    },
  ],
  handles: [
    "Scrolls on native scroll-snap, so swipe, trackpad and wheel work with no script; arrow buttons and the Left, Right, Home and End keys step through it.",
    "Lets the next card peek on a narrow card so the row reads as scrollable, and shows two and a bit from 512px of card width.",
    "Names every card and every button after its item, and falls back to initials when a picture is missing or broken.",
    "Sends a pick at once, keeps that button busy and the others off, and keeps the card open with the reason when it fails.",
    "Ends in a compact receipt of the chosen item, read once by a polite live region.",
  ],
  states: [
    { state: "Step", moves: "The row glides to the next card", timing: "Smooth scroll" },
    { state: "Sending", moves: "The pressed button shows a spinner, the others turn off", timing: "Until the promise settles" },
    { state: "Chosen", moves: "The row gives way to the chosen item", timing: "Instant" },
    { state: "Reduced motion", moves: "The row jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "carousel", title: "Carousel", note: "Slides of any content, with dots, when the slides are not results to pick from." },
    { slug: "comparison-card", title: "Comparison Card", note: "When the person needs to compare a few options closely." },
    { slug: "order-card", title: "Order Card", note: "The next step after picking products." },
  ],
  notes: [],
  whenToUse: [
    "An agent found several things that are easiest to judge by their picture, and the person picks one.",
  ],
  whenNotToUse: [
    "Two to four options that differ in specific ways: use [Comparison Card](/docs/comparison-card).",
    "Choices that are just text: use [Option List](/docs/option-list).",
  ],
};

export default meta;
