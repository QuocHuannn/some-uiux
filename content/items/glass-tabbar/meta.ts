import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glass-tabbar",
  title: "Glass Tab Bar",
  description:
    "A floating glass tab bar for the top-level sections of a phone app, with an optional round action beside it. The chosen tab sits under a lens that glides between tabs, lifts and magnifies the icons it passes while it moves, and can be dragged with a finger. The bar shrinks to a compact pill on scroll down and grows back on scroll up.",
  section: "Components",
  category: "Navigation",
  usedFor: ["The bottom bar of a mobile web app or PWA", "Long feeds where the bar gets smaller while you read", "Three to five sections plus one app-wide action (compose, find)", "App shells over photos and colourful content"],
  examples: [
    { title: "Glass Tab Bar", controls: ["Compose action", "Shrink on scroll", "Compact", "Inbox badge", "None · 3 · 128"], registry: ["glass-tabbar"] },
    { title: "Edge cases", controls: [], registry: ["glass-tabbar"] },
  ],
  registry: ["glass-tabbar"],
  props: [
    {
      rows: [
        { name: "items", type: "GlassTabBarItem[]", description: "{ value, label, icon, badge?, badgeLabel? } in order. Three to five reads best." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (value: string) => void", description: "Controlled or uncontrolled; uncontrolled starts on the first item. Called for presses, drags and keys. When the value is the action's or unknown, no tab is lit and the lens fades out." },
        { name: "action", type: "GlassTabBarItem", description: "An extra circular tab right of the bar (compose, find). Icon only, selectable like the rest, last in the arrow-key order." },
        { name: "compact / defaultCompact / onCompactChange", type: "boolean / boolean / (compact: boolean) => void", default: "– / false / –", description: "Controlled or uncontrolled compact state: icons only, the whole bar a little smaller." },
        { name: "scrollRef", type: "RefObject<HTMLElement | null>", description: "Element whose scrolling drives the compact state; omitted, the page scroll is used." },
        { name: "collapseOnScroll", type: "boolean", default: "true", description: "Shrink after 10px of scrolling down, grow after 10px up or at the top." },
        { name: "label", type: "string", default: "\"Tabs\"", description: "Name of the nav landmark; the tablist inside is named \"<label> sections\"." },
        { name: "className / style", type: "-", description: "On the nav, which you pin yourself (e.g. absolute inset-x-0 bottom-4). The nav is a size container and tabs size from its width, so give it a width (a block or inset-x-0 does). The empty strip around the bar lets clicks through to the page. Pad the end of your scrolling content by the bar's height and offset so the last row stays reachable." },
      ],
    },
  ],
  handles: [
    "One tab stop: the chosen tab. ArrowLeft and ArrowRight choose and focus the previous or next tab, the action included, wrapping (right-to-left aware); Home and End choose the ends",
    "Enter, Space or a tap selects; when the bar is in its small state, any of those also restores full size",
    "Press the chosen tab and the lens lifts; drag past 6px and it follows the finger, resisting past the ends; let go and it lands on the tab nearest to where its speed carries it",
    "touch-action pan-y: a vertical swipe that starts on the bar still scrolls the page",
    "Tab widths share the screen, from 76px down to 50px each, so five tabs and an action fit 390px",
    "Labels stay in the accessibility tree when compact; badges add hidden text such as \"3 new\"",
  ],
  states: [
    { state: "Choose", moves: "The lens glides to the tab; as it speeds up it grows, stretches along its path and turns clear, magnifying the icons it passes, then settles into a soft fill. Each tab's tint follows the lens position", timing: "critically damped spring, 320/36" },
    { state: "Press and drag", moves: "The lens lifts under the finger and follows it, then carries on at the release speed into its tab", timing: "same spring with the hand's speed" },
    { state: "Compact", moves: "The bar and the action scale down from the bottom, labels fade and icons drop to the middle", timing: "glide spring" },
    { state: "Action chosen", moves: "The lens fades away; the action shows a soft fill and its icon turns primary", timing: "120ms out; fill 180ms" },
    { state: "Reduced transparency / increased contrast", moves: "Solid glass; a stronger lens fill and full-strength label ink", timing: "none" },
    { state: "Reduced motion", moves: "The lens and the size change at once, with no lift, stretch or magnification", timing: "0ms" },
  ],
  worksWith: [
    { slug: "liquid-tab-bar", title: "Liquid Tab Bar", note: "Alternative: an inline bar with an inverted lens and opening labels, for top bars and panels." },
    { slug: "glass-surface", title: "Glass Surface", note: "The material of the bar and the action." },
    { slug: "tabs", title: "Tabs", note: "Alternative: switching panels inside a page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A nav landmark around a tablist; every tab, the action included, is role=\"tab\" with aria-selected and a roving tabindex. The magnified copy inside the lens is decorative and hidden. Selection is carried by the lens, the tint and aria-selected, never by colour alone.",
        "The glass turns solid with reduced transparency, and increased contrast strengthens the lens fill and draws labels at full strength.",
      ],
    },
    {
      title: "Things to know",
      paragraphs: [
        "Pass the element that scrolls as scrollRef when the app scrolls inside a container. Put the bar over photos or colourful content: over a flat page the glass has nothing to show.",
        "The bar uses blur and saturation for its glass in every browser; it does not bend the backdrop.",
      ],
    },
  ],
  whenToUse: ["The main navigation of a mobile web app with three to five sections and at most one global action."],
  whenNotToUse: [
    "Wide screens with lots of destinations: a sidebar or a [Site Header](/docs/site-header) fits better.",
    "Switching views inside a card: use a [Segmented Control](/docs/segmented-control) or [Tabs](/docs/tabs).",
  ],
};

export default meta;
