import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "morph-nav",
  title: "Morph Nav",
  description: "A site navigation bar drawn as one continuous surface. A highlight glides between the sections, a section with links grows the bar into its panel and springs to each panel's size as neighbours slide in from the side, and search grows out of the bar itself. It has a compact state for scrolled pages, folds into one menu when its container gets narrow, and keeps one primary action at the end.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "The floating top bar of a marketing or product site",
    "A landing page header that tightens once the page scrolls",
    "Site search that opens inside the bar instead of a separate dialog",
    "A header that has to fit both a wide hero and a phone",
  ],
  examples: [
    { title: "Morph nav", controls: ["Bar", "Regular · Slim", "Sections", "Auto · One menu", "Search", "On · Off"], registry: ["morph-nav"] },
    { title: "Crowded and narrow", controls: ["Width", "Full · 560px · 340px", "Sections", "Three · Seven"], registry: ["morph-nav"] },
  ],
  registry: ["morph-nav"],
  props: [
    {
      rows: [
        { name: "items", type: "MorphNavItem[]", description: "{ value, label, href?, links?, columns?, aside?, footer? }. An item with links (or an aside) opens a panel; any other item is a plain link, or a button that only calls onNavigate. links are { label, description?, icon?, href? }. columns defaults to 2 with more than three links. aside is a card beside the links and footer a quiet row under them; a click on a link or button inside either closes the panel." },
        { name: "brand", type: "{ name, mark, href? }", description: "The brand button at the start: a link with href, a button without. The name hides when compact or folded and stays the accessible name." },
        { name: "action", type: "{ label, onClick?, href?, icon? }", description: "A single call to action pinned after search, such as Book a demo. On a very tight bar its label is the first thing to truncate." },
        { name: "search", type: "{ items, placeholder?, label? }", description: "Search entries { label, description?, group?, icon?, href?, keywords? }. Leave it out to hide search. Ranks label matches first and shows at most six; an empty query lists the first five as Suggested." },
        { name: "current", type: "string", description: "The section the visitor is in now, by its value: a dot under it and aria-current." },
        { name: "compact", type: "boolean", default: "false", description: "A tighter bar (44px instead of 56px, the brand name hidden), e.g. from a scroll listener. The surface springs to the new size." },
        { name: "collapseBelow", type: "number", default: "720", description: "Below this width of its own container (px) the sections fold into one menu. They also fold whenever the expanded bar does not fit, so long labels never overflow." },
        { name: "menuLabel", type: "string", default: "\"Menu\"", description: "Label of the folded menu." },
        { name: "onNavigate", type: "(destination, event) => void", description: "Every destination: panel links, plain items, search results and the brand. destination is { label, href?, section? }. Call event.preventDefault() to route on the client; otherwise links with href navigate as anchors." },
        { name: "label", type: "string", default: "\"Main\"", description: "Accessible name of the nav landmark." },
        { name: "className", type: "string", description: "On the nav, which fills its container; cap it with a max width." },
      ],
    },
  ],
  handles: [
    "Draws the bar, the open panel and search as one surface whose size is written from a spring each frame: a little bounce when it grows, none when it shrinks. The nav only reserves the bar's height, so an open panel floats over the page instead of pushing it.",
    "Glides one highlight between the sections under the mouse or keyboard focus, and rests it on the open section.",
    "Opens a panel after 60ms of mouse rest and closes it 180ms after the mouse leaves the surface; touch and pen open and close on tap with no hover flash. A click right after hover opened a panel keeps it open.",
    "Slides the next panel in from the side it sits on and the previous one out the other way when you move between neighbours; only the open panel is mounted, plus the one leaving.",
    "Turns search into a combobox in the same surface: the bar fades and blurs away, results rank as you type, the active result follows the arrow keys and the pointer, Enter opens it, and the count is announced politely.",
    "Measures a hidden copy of the expanded bar and folds the sections into one menu when the container is below collapseBelow or too narrow for them, and unfolds when room comes back. Long panels and the folded menu scroll inside the surface (at most 60% of the viewport or 26rem); long labels wrap to two lines there.",
    "Closes on Escape (returning focus to the trigger or the search button), on a press outside, and when focus leaves the nav.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The bar paints at its size once the container is measured", timing: "none" },
    { state: "Panel opens", moves: "The surface grows from the bar to the panel's size with a small overshoot; the links fade in from 6px above; the chevron turns", timing: "spring (400/30); 240ms after 40ms" },
    { state: "Next section", moves: "The surface springs to the new panel's size; the new links slide in 28px from that side as the old ones slide out the other way; the highlight glides", timing: "spring; 300ms in, 180ms out" },
    { state: "Panel closes", moves: "The links fade up and out while the surface shrinks back to the bar without a bounce", timing: "120ms; spring (400/42)" },
    { state: "Search", moves: "The bar fades, blurs and shrinks a little as the search row fades in over it; the surface springs to the search size and follows the result count", timing: "200ms, search 75ms later; spring" },
    { state: "Compact or folded", moves: "The bar re-lays out and the surface springs to its new width and height", timing: "spring" },
    { state: "Reduced motion", moves: "Every size change lands at once; panels and search only fade, with no travel, scale or blur", timing: "100 to 200ms fades" },
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "Alternative: a full-width sticky header with a mobile drawer, theme toggle and account slot. Morph Nav is the floating pill whose panels and search are the bar itself." },
    { slug: "menu-bar", title: "Menu Bar", note: "Alternative: application menus of commands (File, Edit, View) in a desktop-style app, not site destinations." },
    { slug: "command-menu", title: "Command Menu", note: "Pairs with it: keep Morph Nav's search for a short list of pages and open a Command Menu for a full index or commands." },
    { slug: "tabs", title: "Tabs", note: "Alternative: switching views inside a page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A nav landmark named by label. The sections are a list; a section with a panel is a button with aria-expanded and, while open, aria-controls pointing at a region labelled by it. The current section carries aria-current (\"page\" on a plain link, \"true\" on a section button) besides its dot, so the state does not rely on colour.",
        "Keyboard: Left and Right walk the sections and wrap (an open panel follows), Home and End go to the ends, Down, Enter or Space open a panel and focus its first link, and Tab from an open section goes into its panel. Inside a panel Up and Down walk the links (Up from the first returns to the section), and Tab past the last link moves on to the next bar control and closes it. Escape closes and returns focus. Focus leaving the nav, or a press outside, closes everything.",
        "Search is a combobox with aria-autocomplete=\"list\" driving a listbox through aria-activedescendant, so focus stays in the input. The heading reads Suggested, the result count or No results, and a polite live region announces the count as you type. Escape or the Close search button returns focus to the search button.",
        "Hover opens panels for a mouse only. Every control is at least 40px tall, and 44px on coarse pointers. The blurred surface turns solid under prefers-contrast and prefers-reduced-transparency.",
      ],
    },
    {
      title: "Morph Nav or Site Header",
      paragraphs: [
        "Both show site sections with panels. Site Header is the full-width page header: sticky with a blur on scroll, a drawer on phones, a theme toggle, an account menu and a More menu when links run out of room. Morph Nav is a floating, centred bar where the panels and search are the same surface as the bar, with a compact state for scrolled pages. Choose Morph Nav for a landing page with a few sections, and Site Header for docs and apps that need account, theme and a drawer.",
      ],
    },
  ],
  whenToUse: [
    "A landing or product site header with a handful of sections, each leading to a few pages.",
    "A header where search should open in place instead of a separate dialog.",
    "A landing page that wants one primary action, such as Book a demo, pinned to the end of the bar.",
  ],
  whenNotToUse: [
    "Docs or app layouts that need an account menu, a theme toggle and a drawer: use [Site Header](/docs/site-header).",
    "Commands in a desktop-style app: use [Menu Bar](/docs/menu-bar).",
    "Switching views inside a page: use [Tabs](/docs/tabs).",
    "A full index of pages and commands: use [Command Menu](/docs/command-menu).",
  ],
};

export default meta;
