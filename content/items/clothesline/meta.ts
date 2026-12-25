import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "clothesline",
  title: "Clothesline",
  description: "Photo prints pegged to a line that drifts past. Pull it and every print swings behind your hand, throw it and it runs, stop and they settle. Buttons bring the next print and stop the line. A short set can hang on a line that ends, still until somebody touches it.",
  section: "Components",
  category: "Media",
  usedFor: [
    "Holiday, wedding or workshop photos on a personal page",
    "A class, club or studio showing this week's work",
    "A lively strip of pictures between two calm sections"
  ],
  examples: [
    {
      title: "Clothesline",
      controls: [],
      registry: [
        "clothesline"
      ]
    },
    {
      title: "The classroom line",
      controls: [],
      registry: [
        "clothesline"
      ]
    }
  ],
  registry: [
    "clothesline"
  ],
  props: [
    {
      rows: [
        {
          name: "photos",
          type: "HungPhoto[]",
          default: "required",
          description: "{ id, src, alt, width, height, caption? }. width and height are the file's own size; prints keep their shape."
        },
        {
          name: "label",
          type: "string",
          default: "required",
          description: "Names the line for screen readers."
        },
        {
          name: "onSelect",
          type: "(photo, index) => void",
          description: "Makes every print a button, to open it large for example."
        },
        {
          name: "speed",
          type: "number",
          default: "22",
          description: "Pixels a second the line moves by itself. Negative runs the other way, 0 holds it still."
        },
        {
          name: "loop",
          type: "boolean",
          default: "true",
          description: "Start over after the last photo. Off, the line ends, never moves by itself, and a set that fits hangs centred."
        },
        {
          name: "defaultPaused",
          type: "boolean",
          default: "false",
          description: "Start stopped."
        },
        {
          name: "photoHeight / gap / sag",
          type: "number / number / number",
          default: "180 / 36 / 26",
          description: "Height of the pictures, space between prints, and how far the line hangs down in the middle, in px."
        },
        {
          name: "swing",
          type: "number",
          default: "1",
          description: "How freely the prints swing, 0 to 2."
        },
        {
          name: "controls",
          type: "boolean",
          default: "true",
          description: "Previous, stop and next under the line; none when everything is in view. Without them, give the page another way to do the same."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the root."
        }
      ]
    }
  ],
  handles: [
    "Swings each print about its own peg as a pendulum: long ones slower, all of them behind the hand.",
    "Hangs as many copies as the width needs and hides them from screen readers, so each photo is read once.",
    "Rests off screen, in a hidden tab, and as soon as a still line has settled.",
    "Tells a pull from a press: a pull that ends on a photo does not open it.",
    "Brings a photo into view when the keyboard reaches it, and holds the line there."
  ],
  states: [
    {
      state: "By itself",
      moves: "The line drifts and the prints sway a little",
      timing: "22px a second"
    },
    {
      state: "Mouse over it, or focus inside",
      moves: "The line slows to a stop, so a photo can be read or pressed",
      timing: "about 1s"
    },
    {
      state: "Pulled or thrown",
      moves: "The line follows the hand; the prints lag and swing out",
      timing: "until they settle"
    },
    {
      state: "Previous, next",
      moves: "The line runs to the next print and stops with it in the middle",
      timing: "about 600ms"
    },
    {
      state: "At an end",
      moves: "The line gives a little and comes back; that button is marked unavailable",
      timing: "about 500ms"
    },
    {
      state: "Reduced motion",
      moves: "Prints hang still at a slight tilt. A pull and the buttons still move the line, at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "lightbox",
      title: "Lightbox",
      note: "The pressed photo, large."
    },
    {
      slug: "marquee",
      title: "Marquee",
      note: "Any content in a straight, steady loop."
    },
    {
      slug: "photo-grid",
      title: "Photo Grid",
      note: "When all of them should be seen at once."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The photos are a list read once each, whatever is hung twice. Left and Right move along the line; with onSelect they move from photo to photo. The buttons do everything a pull does, and the photo they bring is read out. The line runs left to right in every language, and so do its buttons."
      ]
    }
  ],
  whenToUse: [
    "Five to a dozen photos that make a mood together."
  ],
  whenNotToUse: [
    "Photos people compare or search: use [Photo Grid](/docs/photo-grid).",
    "Logos and quotes: use [Marquee](/docs/marquee)."
  ]
};

export default meta;
