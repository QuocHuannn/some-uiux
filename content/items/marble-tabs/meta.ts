import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "marble-tabs",
  title: "Marble Tabs",
  description:
    "Tabs in large type where a small glass marble fills the letter o of the open one. Choose another word and the marble leaves its hole, bounces across the letters in between and settles in the new o, while the page below takes on its colour strip by strip. Labels without an o end in the marble instead.",
  section: "Components",
  category: "Navigation",
  usedFor: ["The few pages of a small site", "Chapters of a menu, a cookbook or a portfolio", "Day, week, month and year over one figure"],
  examples: [
    { title: "Marble Tabs", controls: [], registry: ["marble-tabs"] },
    { title: "Words without an o", controls: [], registry: ["marble-tabs"] },
    { title: "Many words, another font", controls: [], registry: ["marble-tabs"] },
  ],
  registry: ["marble-tabs"],
  props: [
    {
      title: "MarbleTabs",
      rows: [
        { name: "tabs", type: "MarbleTab[]", default: "required", description: "{ value, label, content?, color?, disabled? }. The first o in the label is the hole. color tints the page of that tab, lightly, so the theme's text stays readable on it. With no content at all only the row of words is drawn." },
        { name: "label", type: "string", default: "required", description: "The accessible name of the tab list." },
        { name: "value / defaultValue", type: "string", default: "first tab that is not disabled", description: "Controlled or not. A value that is not among the tabs shows the first open one, and counts again when its tab is back." },
        { name: "onValueChange", type: "(value: string) => void", description: "Another tab was picked. If a controlled value does not follow, the marble stays where it is." },
        { name: "activationMode", type: "\"automatic\" | \"manual\"", default: "\"automatic\"", description: "Arrow keys open the tab they reach, or only move the focus and Enter or Space opens it." },
        { name: "keepMounted", type: "boolean", default: "false", description: "Keep every page in the DOM, hidden, so what was typed in it survives." },
        { name: "textSize", type: "[number, number]", default: "[28, 60]", description: "Smallest and largest size of the words in px. They are as big as one line allows; under the smallest they wrap." },
        { name: "marble", type: "string", default: "var(--chart-5)", description: "The colour of the marble. Or set --su-marble-color on any parent." },
        { name: "className / panelClassName", type: "string", description: "The font comes from className, for example font-serif." },
      ],
    },
  ],
  handles: [
    "At rest nothing is measured: the browser lays out the hole with the letters, so any font, any number of lines and a late web font are fine.",
    "The first small or capital o is the hole, Greek and Cyrillic ones too. An o with an accent keeps it, and such a label ends in the marble.",
    "Arabic, Hindi and other scripts whose letters join stay in one piece and go down as one key.",
    "Picking again while the marble is on its way finishes the jump it is in and turns from there; the page is always the last one picked.",
    "On more than one line the marble leaps to the line of the new word first, then runs along it.",
  ],
  states: [
    { state: "Another tab", moves: "The marble hops over up to five letters and drops into the new hole; each letter it hits goes down and springs back", timing: "0.35 to 0.95s" },
    { state: "The page", moves: "Changes at once with a short rise; its tint falls in stripes, one per letter hit", timing: "260ms; stripes 500ms each" },
    { state: "Landing", moves: "The marble squashes and the letters around it jump", timing: "about 300ms" },
    { state: "Pointing at a tab", moves: "Its hole opens a little", timing: "410ms, glide" },
    { state: "New width on the way", moves: "Everything goes to its end at once", timing: "0ms" },
    { state: "Reduced motion", moves: "The marble, the page and the tint change place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "fit-headline", title: "Fit Headline", note: "The same big type for a line that is not a control." },
    { slug: "tabs", title: "Tabs", note: "Inside a page, for the smaller choices." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A tablist with one tab stop. Left and Right move and wrap, mirrored in right-to-left pages, Home and End go to the ends, and disabled tabs are skipped. Every tab is named with its plain word; the letters and the marble are hidden from screen readers.",
        "The open tab is not told by the marble's colour alone: its word is in the full text colour, the others are muted and their o is hollow.",
      ],
    },
  ],
  whenToUse: ["Two to eight short words that are the main way through a small site, where the type is the design."],
  whenNotToUse: ["Settings, tables and other tools: use [Tabs](/docs/tabs).", "A choice without pages: use [Segmented Control](/docs/segmented-control).", "Sections with menus: use [Morph Nav](/docs/morph-nav)."],
};

export default meta;
