import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "water-search",
  title: "Water Search",
  description:
    "A search field on a pool of words. Typing stirs the water: matches come up in clear drops that run out of the field, the best one the largest, and the other words go down out of focus. Underneath it is a plain combobox with a result list: arrow keys, Enter, Escape, accents, results from a server, and a state for no results.",
  section: "Components",
  category: "Forms",
  usedFor: ["The first screen of a recipe, book or plant site, where people do not yet know what they want", "A collection of tens or hundreds of names worth browsing", "A home page search that shows what there is to find"],
  examples: [
    { title: "Water Search", controls: [], registry: ["water-search"] },
    { title: "Results from a server, thousands of them", controls: ["The server is down"], registry: ["water-search"] },
    { title: "Right to left, with the list always there", controls: [], registry: ["water-search"] },
  ],
  registry: ["water-search"],
  props: [
    {
      rows: [
        { name: "items", type: "{ id, label, hint?, keywords? }[]", default: "required", description: "Everything that can be found. `hint` is a second line and is searched too; `keywords` find an item without being shown. Any number works: the first ones that fit float on the water, up to 64, and the search goes through all of them. With `onSearch` they are only the words on the water." },
        { name: "label", type: "string", default: "required", description: "Names the search, the field and the list." },
        { name: "placeholder", type: "string", default: "the label", description: "Shown in the empty field." },
        { name: "query / defaultQuery", type: "string", default: '""', description: "The text in the field, controlled or not." },
        { name: "onQueryChange", type: "(query) => void", description: "Every change of the text, also when it is cleared or a result is chosen." },
        { name: "onSelect", type: "(item) => void", description: "A result was chosen: a press on a drop, a word or a row, or Enter." },
        { name: "onSearch", type: "(query, signal) => Promise<items>", description: "Finds the results somewhere else, after a short pause in typing. `signal` aborts when the text changes. Your order is kept. A rejected promise shows a message and a button to try again." },
        { name: "list", type: '"auto" | "always" | "never"', default: '"auto"', description: "The visible result list. auto: on narrow screens, without WebGL2, and behind a button when there are more results than drops. never: only for screen readers." },
        { name: "maxResults", type: "number", default: "50", description: "The most rows in the list. The number in the bar counts all of them." },
        { name: "color", type: "string", default: "the theme's accent", description: "The water: a theme token, a CSS variable or any CSS colour. Pale in light mode, deep in dark mode." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the water still. It also comes to rest by itself after five quiet seconds, and does nothing off screen or in a hidden tab." },
        { name: "text", type: "Partial<WaterSearchText>", description: "The words of the interface, for other languages: clear, searching, none, noneHint, failed, retry, found, showAll, hideList." },
        { name: "className / style", type: "-", description: "On the box. It is 30rem high; set another height here." },
      ],
    },
  ],
  handles: [
    "Finds Phở bò with \"pho bo\" and Crème brûlée with \"creme\", and marks the letters that match.",
    "Ranks a match at the start first, then at the start of a word, then inside, then in the second line.",
    "Gives every drop a place of its own: on its word, or as near as there is room. A word that a drop would half cover goes down under it.",
    "Keeps the picked result while late results come in around it.",
    "Leaves the keys of an input method alone while it composes.",
    "Hands the focus to the field when a button that has it goes away.",
    "Uses fewer pixels on large screens and stops drawing when nothing moves.",
  ],
  states: [
    { state: "Before a search", moves: "One drop rests on a word; it goes to the word under the pointer, which leaves small waves", timing: "spring, about 600ms" },
    { state: "Typing", moves: "The bar swells, a wave runs out, words sink or light up, drops run to the matches", timing: "about 700ms" },
    { state: "Arrow keys", moves: "The picked match gets the big drop, the last one shrinks", timing: "about 500ms" },
    { state: "Waiting for a server", moves: "The bar says so; the words dim until the results are there", timing: "until the answer" },
    { state: "No results", moves: "The drops go back into the bar and a line says what was not found", timing: "about 500ms" },
    { state: "Reduced motion", moves: "Still water; drops are at their places at once", timing: "none" },
    { state: "No WebGL2, or forced colours", moves: "The same words and results on a plain gradient, with the list always visible", timing: "300ms" },
  ],
  worksWith: [
    { slug: "combobox", title: "Combobox", note: "For a value in a form." },
    { slug: "expanding-search", title: "Expanding Search", note: "For a search in a header or a toolbar." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: ["Type to search. Arrow Down and Arrow Up go through all results, also those without a drop. Enter chooses, Escape clears the text. An Escape in an empty field is left to the page."],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a combobox and the results are a listbox with every result, visible or not. The words on the water and on the drops are hidden from screen readers, because the list says the same. The number of results and the first one are announced after each search.",
      ],
    },
  ],
  whenToUse: ["Browsing is part of the fun: recipes, books, plants, people.", "The search is the main thing on the screen."],
  whenNotToUse: ["The search has to stay small: use [Expanding Search](/docs/expanding-search).", "People look for the same record many times a day: use [Combobox](/docs/combobox) or a command menu."],
};

export default meta;
