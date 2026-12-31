import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "waterline-headline",
  title: "Waterline Headline",
  description:
    "A headline standing in water. The surface crosses the letters: above it they are plain, below it they bend, take on the water's colour and are mirrored. It tilts and ripples as the pointer passes, and scrolling can flood or drain it. The headline is real text in any language, and what you put under it stands in the water, still and readable.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["The opening of a page about water, travel, weather, calm or the sea", "A level or a share of something, told by the words themselves", "A story chapter whose title is swallowed as the reader scrolls on"],
  examples: [
    { title: "Waterline Headline", controls: [], registry: ["waterline-headline"] },
    { title: "Flooded by the scroll", controls: [], registry: ["waterline-headline"] },
    { title: "Set the level", controls: ["Level", "Colour", "Language", "English Arabic Vietnamese", "Pause"], registry: ["waterline-headline"] },
  ],
  registry: ["waterline-headline"],
  props: [
    {
      rows: [
        { name: "title", type: "ReactNode", default: "required", description: "The headline: text, or text with simple inline tags such as em." },
        { name: "as", type: '"h1" to "h6"', default: '"h2"', description: "The heading level." },
        { name: "level", type: "number", description: "How much of the headline is under water, 0 to 1. Changes glide, or show at once while the water is held still. Left out, the surface crosses the last line, wherever the text wraps." },
        { name: "scroll", type: '"rise" | "fall" | "none"', default: '"none"', description: "rise: the water climbs over the headline as it leaves the top of the page or of its scroll box. fall: it drains." },
        { name: "color", type: "string", default: "the theme's accent", description: "The water: a theme token, a CSS variable or any CSS colour. The letters keep their own colours, inline tags included. Both follow light and dark." },
        { name: "strength", type: "number", default: "0.4", description: "How strongly the water is coloured, 0 to 1. Above about 0.6, check the text you put in it." },
        { name: "interactive", type: "boolean", default: "true", description: "The surface tilts, ripples and glints under the pointer." },
        { name: "speed", type: "number", default: "1", description: "Speed of the water. 0 holds it still." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the water still. It also rests off screen and in hidden tabs." },
        { name: "titleClassName", type: "string", description: "Classes for the headline: size, weight, alignment, colour. With a new text size, set the line height too, e.g. leading-none." },
        { name: "children", type: "ReactNode", description: "What stands in the water under the headline." },
        { name: "className / style", type: "-", description: "On the root. The water fills it from the surface to the bottom edge, so its height is the depth." },
      ],
    },
  ],
  handles: [
    "Reads the headline as the browser laid it out: wrapping, hyphens, inline tags and their colours, emoji, right-to-left scripts, zoom and late web fonts all come out right.",
    "Moves the surface with the text when a resize wraps it differently, so the same line stays half under.",
    "Follows the pointer with a tilt on a spring and ripples that match its speed.",
    "Takes its colours from the theme and changes with it at once.",
    "Keeps the HTML letters where they are, so the headline can be selected, searched, translated and printed.",
  ],
  states: [
    { state: "At rest", moves: "A slow swell; the letters below sway a little", timing: "continuous, stops with paused" },
    { state: "Pointer crosses", moves: "The surface leans away, ripples spread, a glint follows", timing: "settles in about 1s" },
    { state: "Level or scroll changes", moves: "The surface glides to its new height", timing: "spring, about 800ms" },
    { state: "Reduced motion", moves: "Still water across the letters; scroll and pointer do nothing, a new level shows at once", timing: "none" },
    { state: "No WebGL2, high contrast mode", moves: "Plain letters, over a flat pool of colour when WebGL2 is missing", timing: "none" },
  ],
  worksWith: [
    { slug: "water-caustics", title: "Water Caustics", note: "A whole surface of water behind other content." },
    { slug: "fit-headline", title: "Fit Headline", note: "Sizes a headline to the width of its box." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is one ordinary heading: the drawing is hidden from screen readers and the letters behind it are the real ones. The part above the surface keeps full contrast. Under a high level most of a word is wavy, so keep words that must be read quickly mostly above water.",
        "The water moves for as long as it is on screen. If your page has a pause control, connect it to paused.",
      ],
    },
  ],
  whenToUse: ["One short headline on a page, set large. Below about 48 px the bend is hard to see."],
  whenNotToUse: ["Running text or long titles.", "Several on one page: each uses its own graphics context.", "A meter that must be read exactly: use [Progress](/docs/progress)."],
};

export default meta;
