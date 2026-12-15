import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "liquid-tab-bar",
  title: "Liquid Tab Bar",
  description:
    "An icon bar for switching between the few top-level areas of an app. A dark pill (the lens) springs to the chosen tab and takes its width; inside it the tabs are drawn again in inverted colours, so outline icons fill in as it passes. The chosen label opens as the lens arrives, counts roll, and the lens can be grabbed and thrown along the bar.",
  section: "Components",
  category: "Navigation",
  usedFor: ["The bottom bar of a phone layout: agents, chats, library, usage", "The main areas of a compact app shell", "Section switching with unread counts", "A playful top bar on a product or landing page"],
  examples: [
    { title: "Liquid Tab Bar", controls: ["Labels", "Chosen tab · Every tab · Icons only", "Unread", "None · 2 · 14 · 250"], registry: ["liquid-tab-bar"] },
    { title: "Edge cases", controls: [], registry: ["liquid-tab-bar"] },
  ],
  registry: ["liquid-tab-bar"],
  props: [
    {
      rows: [
        { name: "tabs", type: "LiquidTab[]", description: "{ value, label, icon, activeIcon?, badge?, badgeLabel? } in order. activeIcon is drawn inside the lens; without it the icon is filled in, which suits closed outline shapes." },
        { name: "value / onValueChange", type: "string / (value: string) => void", description: "Controlled: the chosen tab, and the call when a tab is chosen by press, throw or keyboard." },
        { name: "labels", type: "\"active\" | \"always\" | \"none\"", default: "\"active\"", description: "Show the chosen tab's label, every label, or icons only. Labels are cut at 7.5rem; names stay whole for screen readers." },
        { name: "label", type: "string", default: "\"Sections\"", description: "Accessible name of the tab list." },
        { name: "id", type: "string", description: "Base for the tab and panel ids. Wire panels with liquidPanelId(id, value) and liquidTabId(id, value)." },
        { name: "className", type: "string", description: "Extra class on the tab list." },
      ],
    },
    {
      title: "liquidTabId / liquidPanelId",
      rows: [{ name: "(id, value)", type: "string", description: "The id of a tab and of the panel its aria-controls points at, for a panel's id and aria-labelledby." }],
    },
  ],
  handles: [
    "Arrow keys choose the previous or next tab and move focus there, wrapping (right-to-left aware); Home and End choose the ends",
    "Only one set of tabs is exposed: the inverted copy inside the lens is decorative",
    "The lens can be dragged from the chosen tab and let go: it coasts to the tab its release speed points at, a fast release never lands back home, and it pulls back with growing resistance beyond the first and last tab",
    "A tap still chooses: a drag needs 6px of sideways travel, and a vertical swipe over the bar keeps scrolling the page",
    "The lens leans a few pixels toward a tab under the mouse; touch never leans",
    "Label widths are measured after mount and again when fonts load, so the lens lands on the exact box",
  ],
  states: [
    { state: "First render", moves: "The lens appears on the chosen tab", timing: "none" },
    { state: "Choose a tab", moves: "The lens slides and resizes as one pill; the old label fades at once, the new one opens and fades in as the lens arrives", timing: "glide spring; label fade 120ms out, 280ms in after 160ms" },
    { state: "Throw", moves: "The lens follows the hand, then carries on at the release speed into its landing tab", timing: "glide spring with the hand's speed" },
    { state: "Hover", moves: "The lens leans 3px toward the hovered tab", timing: "glide spring" },
    { state: "Badge", moves: "Digits roll; at 0 the badge scales away", timing: "420ms; pop spring" },
    { state: "Reduced motion", moves: "The lens and the labels jump to their places, no lean", timing: "0ms" },
  ],
  worksWith: [
    { slug: "tabs", title: "Tabs", note: "Alternative: text tabs for panels inside a page, with underline, pill and vertical styles." },
    { slug: "segmented-control", title: "Segmented Control", note: "Alternative: a compact filter or a view toggle." },
    { slug: "tool-dock", title: "Tool Dock", note: "Alternative: tools that stay chosen in an editor, rather than sections of an app." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bar is a tablist with a roving tabindex: the chosen tab is the one tab stop, with aria-selected, and aria-controls pointing at its panel whenever that panel is on the page (a reference to a missing element would be invalid). Each tab's name is its label plus its count, read from badgeLabel when given (\"Inbox, 2 unread\"), even when the label is hidden. The inverted copy and the lens are aria-hidden.",
      ],
    },
    {
      title: "Liquid Tab Bar or Tabs",
      paragraphs: ["Tabs switches panels within a page and reads well with text only. Liquid Tab Bar is for the few top-level sections of an app, each with an icon, where the selection should feel like an object you can push."],
    },
  ],
  whenToUse: ["Switching between three to seven peer sections that each have an icon, such as an app's main areas."],
  whenNotToUse: [
    "Text-only panels inside a page: use [Tabs](/docs/tabs).",
    "A compact filter or view toggle: use a [Segmented Control](/docs/segmented-control).",
    "Site navigation with menus of links: use a [Site Header](/docs/site-header).",
  ],
};

export default meta;
