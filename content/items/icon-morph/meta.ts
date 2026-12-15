import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "icon-morph",
  title: "Icon Morph",
  description: "Two-state icons that morph instead of swapping: menu to close, play to pause, plus to check, copy to check, sun to moon, a turning chevron, a bell that rings on and a heart that bursts when liked. Toggle mid-way and it reverses from where it is.",
  section: "Components",
  category: "Actions",
  usedFor: ["A menu button that becomes a close button", "Play and pause in a player or a run viewer", "Add and copy actions that confirm with a check in place", "Like, notify and theme toggles", "Disclosure chevrons"],
  examples: [
    { title: "Icon Morph", controls: ["Size", "20 24 32", "Stroke", "1.5 1.75 2"], registry: ["icon-morph"] },
    { title: "In buttons", controls: [], registry: ["icon-morph", "button", "tooltip", "motion"] },
  ],
  registry: ["icon-morph"],
  props: [
    {
      rows: [
        { name: "name", type: '"menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart"', description: "Which icon. Required." },
        { name: "state", type: "boolean", default: "false", description: "The second state: close, pause, check, moon, turned, alerts on, liked." },
        { name: "size", type: "number", default: "24", description: "Rendered size in px." },
        { name: "strokeWidth", type: "number", default: "1.75", description: "Stroke width in the 24-unit grid." },
        { name: "turn / pointing", type: 'number / "down" | "right"', default: '180 / "down"', description: "chevron only: how far it turns when on, and where it points at rest (90 and right for a disclosure)." },
        { name: "...svg props", type: "SVGProps", description: "className, style and the rest go on the svg. It is aria-hidden: name the button around it." },
        { name: "ICON_MORPH_NAMES", type: "readonly IconMorphName[]", description: "Every name, for a picker or a test." },
      ],
    },
  ],
  handles: [
    "One spring per icon drives every moving part, so a quick second press reverses from the middle instead of restarting",
    "Paths that morph share one command structure and interpolate point by point; strokes that appear are drawn on",
    "The spring writes attributes directly: no React render per frame",
    "Server render and first paint already show the right state, so there is no flash on hydration",
    "The bell rings once each time it turns on; the heart pops with a ring and seven sparks once per like",
    "Liked hearts take the red of a like and keep it; everything else follows currentColor",
  ],
  states: [
    { state: "Toggle", moves: "Lines turn and slide, shapes reshape, a check draws in", timing: "glide spring, about 400ms to settle" },
    { state: "Bell on", moves: "The bell swings from its top and settles", timing: "900ms, ease out" },
    { state: "Heart liked", moves: "The heart pops past its size; a ring widens and sparks fly out", timing: "450–600ms, ease out" },
    { state: "Reduced motion", moves: "The end state at once; no ring, no burst", timing: "0ms" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Pass it as the icon of an icon-only Button with aria-pressed or aria-expanded." },
    { slug: "copy-button", title: "Copy Button", note: "A complete copy control with clipboard handling and a failure state." },
    { slug: "theme-toggle", title: "Theme Toggle", note: "The wired light and dark switch, with its own filled sun and moon and the page reveal." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The icon is decorative (aria-hidden, not focusable). Put it in a real button that carries the name and the state: aria-expanded for menu and chevron, aria-pressed for play, like and alerts. Keep the name stable (\"Menu\", \"Like\") and let the state attribute say on or off; a tooltip can follow the state (\"Pause\").",
      ],
    },
  ],
  whenToUse: ["Icon buttons that toggle between two states and should show the change in place."],
  whenNotToUse: [
    "An icon that never changes: use a plain icon.",
    "Copying to the clipboard: use [Copy Button](/docs/copy-button), which also handles a blocked clipboard.",
    "Switching the page theme: use [Theme Toggle](/docs/theme-toggle).",
  ],
};

export default meta;
