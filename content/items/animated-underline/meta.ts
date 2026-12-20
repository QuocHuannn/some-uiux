import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "animated-underline",
  title: "Animated Underline",
  description:
    "Link underlines that move, in four styles: one grows out from the centre, one slides in from the start and leaves through the far end, one is drawn at rest and runs off then draws itself back, and one rises into a highlight behind the words. They answer hover and keyboard focus, wrap across lines with a line under each, and stay drawn on touch screens so links remain recognisable.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["Links in a site header, footer or editorial nav", "Inline links in long prose that should feel crafted", "A current-page marker that is a line rather than a pill"],
  examples: [
    { title: "Animated Underline", controls: ["From", "Start End", "Thickness", "Hairline Regular Bold"], registry: ["animated-underline"] },
    { title: "Nav and prose", controls: [], registry: ["animated-underline"] },
  ],
  registry: ["animated-underline"],
  props: [
    {
      rows: [
        { name: "variant", type: '"center" | "slide" | "redraw" | "fill"', default: '"slide"', description: "center grows from the middle; slide comes in from one end and leaves through the other; redraw rests drawn and, on hover or focus, runs off and draws back; fill rises from a line into a highlight behind the words." },
        { name: "as", type: '"a" | "button" | "span"', default: '"a"', description: "The element it renders, with all of that element's props (href, onClick, aria-current…). A button gets type=\"button\"." },
        { name: "from", type: '"start" | "end"', default: '"start"', description: "Which end slide and redraw enter from. Use end for right-to-left text." },
        { name: "thickness", type: "number", default: "0.08", description: "Line thickness as a share of the font size, so it scales with the text." },
        { name: "color", type: "string", default: "currentColor", description: "Line (and fill) colour, any CSS colour." },
        { name: "fillTextColor", type: "string", default: "var(--background)", description: "Text colour while fill is up, so the words read on a text-coloured fill. Change it with color." },
        { name: "active", type: "boolean", default: "false", description: "Keep the line drawn (or the fill up), e.g. on the current page's link." },
        { name: "touchRest", type: "boolean", default: "true", description: "On touch screens, rest center and slide with the line drawn so links stay recognisable. Turn it off for nav items that mark the current page with active." },
        { name: "children / className / style", type: "-", description: "The words and the element's classes." },
      ],
    },
  ],
  handles: [
    "Draws the line as a background on the text itself, repeated on every line box, so a link that wraps is underlined on each line",
    "Shows the line (or fill) on keyboard focus as well as hover, next to the kit's focus outline",
    "Plays redraw once per hover from start to end: leaving halfway does not cut it short and re-entering does not restart it",
    "Keeps center and slide drawn at rest on touch screens, where nothing hovers, and never leaves a stuck hover after a tap",
    "Animates only background size and position, which repaint without moving anything around the text",
  ],
  states: [
    { state: "Rest", moves: "center and slide: no line (drawn on touch screens); redraw and fill: a line", timing: "none" },
    { state: "Hover or keyboard focus", moves: "The line grows in, runs off and back, or rises into a fill", timing: "280ms (fill 410ms, redraw 620ms once)" },
    { state: "Leave", moves: "center shrinks to its middle, slide leaves through the far end, fill sinks back to a line", timing: "280ms" },
    { state: "Active", moves: "Line drawn or fill up, steady", timing: "none" },
    { state: "Reduced motion", moves: "The same states, switched without movement", timing: "instant" },
  ],
  worksWith: [
    { slug: "highlighter", title: "Highlighter", note: "Hand-drawn marks that draw once when a phrase scrolls into view." },
    { slug: "site-header", title: "Site Header", note: "Links that can use these underlines." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It renders a real link or button, so names, roles and keyboard behaviour are the element's own. The focus outline is kept; the underline adds to it rather than replacing it.",
        "Links in running text should be recognisable without colour alone: in prose prefer redraw or fill, which rest with a line, or give center and slide links a colour that stands apart.",
      ],
    },
  ],
  whenToUse: ["Text links and text-only nav items where a small, considered hover adds polish."],
  whenNotToUse: ["Marking up a phrase for emphasis rather than a link: use [Highlighter](/docs/highlighter).", "Tab bars with a moving indicator: use [Tabs](/docs/tabs)."],
};

export default meta;
