import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hide-on-scroll",
  title: "Hide On Scroll",
  description:
    "A toolbar that makes room for reading. Scrolling down slides it out of view; the first short scroll back up returns it, and near the top it simply stays. A hairline appears under it once content passes beneath. Direction is judged over a few pixels of travel rather than single events, so trackpad jitter and the bounce at either end never make it flicker, and keyboard focus moving into the bar always brings it back. HideOnScroll is a framed scroll region with a top or bottom bar; useHideOnScroll gives the same behaviour to a page header that follows the window.",
  section: "Components",
  category: "Layout",
  usedFor: [
    "Reading views and long feeds inside a card or a phone-sized panel, where the toolbar would otherwise eat a fifth of the height",
    "A bottom action bar on a phone that steps aside while you read and comes back when you reach for it",
    "The site header of a long page, through useHideOnScroll on the window",
  ],
  examples: [{ title: "Hide On Scroll", controls: ["Bar", "Top Bottom", "Pinned", "Off On"], registry: ["hide-on-scroll", "button"] }],
  registry: ["hide-on-scroll"],
  props: [
    {
      rows: [
        { name: "bar", type: "ReactNode", default: "required", description: "The toolbar's content: a title, buttons, a search field." },
        { name: "children", type: "ReactNode", default: "required", description: "The scrolling content." },
        { name: "side", type: '"top" | "bottom"', default: '"top"', description: "Top slides up out of view; bottom slides down, like a phone's action bar." },
        { name: "maxHeight", type: "number", default: "320", description: "Height of the scroll region, px." },
        { name: "label", type: "string", default: '"Scrollable content"', description: "Accessible name of the scroll region, which is a focusable region so the arrow keys scroll it." },
        { name: "barLabel", type: "string", description: "Makes the bar a named toolbar." },
        { name: "pinned", type: "boolean", default: "false", description: "Keep the bar shown, for example while a menu opened from it is up." },
        { name: "hideAfter / revealAfter", type: "number", default: "12 / 8", description: "Scroll distance, px, before the bar hides or returns. Returning is quicker on purpose: reaching back for the bar should never take effort." },
        { name: "topGuard", type: "number", default: "24", description: "Within this many px of the top the bar always shows." },
        { name: "onHiddenChange", type: "(hidden) => void", description: "Called when the bar hides or returns." },
      ],
    },
    {
      title: "useHideOnScroll(options)",
      rows: [
        { name: "options", type: "{ hideAfter, revealAfter, topGuard, pinned }", description: "As on the component." },
        { name: "returns", type: "{ ref, hidden, atTop }", description: "Attach `ref` to a scroll container, or leave it unattached to follow the window. Translate your own header by `hidden` and show a divider when not `atTop`." },
      ],
    },
  ],
  handles: [
    "Direction is decided from accumulated travel, reset whenever the direction flips, so a trackpad's small reversals and momentum overscroll at either end never toggle the bar.",
    "Coming back takes less travel than going away, so the bar answers the first deliberate scroll up.",
    "Keyboard focus moving into the bar (Shift+Tab from the content, or a screen reader's cursor) pins it shown until focus leaves; a mouse click on one of its buttons does not, so the bar still steps aside on the next scroll down. The bar's controls stay in the tab order while it is hidden.",
    "The bar is sticky inside the scroller, so it takes room only at the top of the content and no height has to be measured or passed in; the region's scroll padding follows the bar's height, so focused content scrolls clear of it.",
    "When the content stops being scrollable (shorter text, a wider screen) the bar returns and stays.",
    "Scroll handling is passive and batched to one check per frame.",
  ],
  states: [
    { state: "Scroll down", moves: "The bar slides out by its own height", timing: "410ms, glide" },
    { state: "Scroll up", moves: "It slides back in", timing: "410ms, glide" },
    { state: "Leave the top", moves: "The hairline under the bar fades in", timing: "180ms" },
    { state: "Reduced motion", moves: "The bar is drawn shown or hidden without sliding", timing: "0ms" },
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "Pair with useHideOnScroll for a page header that gets out of the way." },
    { slug: "scroll-progress", title: "Scroll Progress", note: "Shows how far through a long read someone is while the bar is away." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Hiding is visual only: the bar is never removed, made inert or hidden from screen readers, and moving focus into it brings it back. The scroll region is a named, focusable region with a visible focus ring, so keyboard users can scroll it with the arrow keys, Page Up and Page Down.",
      ],
    },
  ],
  whenToUse: ["Long content under a toolbar people use now and then, where more lines of text matter more than constant access."],
  whenNotToUse: [
    "Short content that barely scrolls, or a toolbar people use constantly while reading, such as an editor's formatting bar.",
    "Bars that carry status people must always see, like a connection warning or an unsaved changes notice.",
  ],
};

export default meta;
