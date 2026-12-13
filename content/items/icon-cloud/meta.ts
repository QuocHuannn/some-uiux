import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "icon-cloud",
  title: "Icon Cloud",
  description:
    "Icons on a sphere that turns in 3D. It drifts, steers towards the pointer, drags with inertia, and eases the icon you click or focus to the front. Every icon is a real button in one toolbar (a single tab stop with arrow keys), so the cloud is also the list. Pauses offscreen and in hidden tabs; still with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "An integrations or \"works with\" section",
    "A playful picker for tools, skills or data sources",
    "A hero visual for a platform with many connectors",
  ],
  examples: [
    { title: "Icon Cloud", controls: ["Drift"], registry: ["icon-cloud", "switch"] },
    { title: "In an integrations section", controls: [], registry: ["icon-cloud", "button"] },
  ],
  registry: ["icon-cloud"],
  props: [
    {
      title: "IconCloud",
      rows: [
        { name: "items", type: "IconCloudItem[]", description: "{ id, label, icon }. label names the button; icon is any node (an svg, an img with alt=\"\") and is hidden from screen readers. Around 12 to 40 reads well." },
        { name: "selected / defaultSelected / onSelect", type: "string | null, (id) => void", description: "The pressed icon (aria-pressed), controlled or not. Clicking an icon, or Enter or Space on it, selects it and brings it to the front." },
        { name: "speed", type: "number (deg/s)", default: "12", description: "Drift while nothing else moves it; with the pointer over the cloud it steers towards the pointer instead (holding still when the pointer is in the middle). 0 for none." },
        { name: "label", type: "string", default: "\"Icons\"", description: "Accessible name of the toolbar." },
        { name: "paused", type: "boolean", default: "false", description: "No drift. Dragging, clicking and keys still turn it." },
        { name: "className", type: "string", description: "On the root, a square that fills its width up to 360px; change the max width here." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "fibonacciSphere(n)", type: "SpherePoint[]", description: "n evenly spread points on the unit sphere." },
        { name: "turn(point, rx, ry) / frontOf(point)", type: "functions", description: "Rotate a point by yaw then pitch, and the rotation that brings a point to the front." },
      ],
    },
  ],
  handles: [
    "Renders each icon as a DOM button, so any React node works as an icon and clicks need no hit-testing.",
    "Places icons in container units, so the server renders the sphere already arranged and nothing jumps on hydration.",
    "Writes only transform, opacity and z-index per frame; far icons shrink and fade, near ones come forward.",
    "Eases the shortest way to the picked icon, carries a drag's speed on release, and ignores the click that ends a drag.",
    "Runs the frame loop only while something moves and the cloud is on screen in a visible tab.",
  ],
  states: [
    { state: "Drifting", moves: "Slow turn about the vertical axis", timing: "speed deg/s" },
    { state: "Pointer over", moves: "Steers towards the pointer, faster towards the edge", timing: "Live" },
    { state: "Dragging", moves: "Follows the pointer, then glides", timing: "320ms half-life" },
    { state: "Picked or keyboard focus", moves: "Eases that icon to the front; drift holds while keyboard focus is inside", timing: "420 to 1100ms ease-out" },
    { state: "Reduced motion", moves: "A still sphere; picking jumps the icon to the front", timing: "0ms" },
  ],
  worksWith: [
    { slug: "integrations-section", title: "Integrations Section", note: "A flat grid of the same connectors with their details." },
    { slug: "logo-cloud", title: "Logo Cloud", note: "A quiet row or marquee when 3D is too much." },
    { slug: "hero-globe", title: "Hero Globe", note: "The same 3D feel for places instead of tools." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The cloud is a toolbar: one tab stop, Left and Right (or Up and Down) move between icons, Home and End go to the first and last, and focusing an icon with the keyboard turns it to the front and holds the drift. Each button has its label as its name and as a tooltip; the pressed one says so with aria-pressed. Show what a pick means next to the cloud, in a live region, as the examples do.",
        "Buttons are 40px squares. Motion is transform and opacity only, one frame loop that stops offscreen, in hidden tabs, and when nothing moves. With prefers-reduced-motion the sphere is still and picks jump.",
      ],
    },
  ],
  whenToUse: [
    "Many tools or sources where the feeling of \"lots, all connected\" matters more than reading each name.",
  ],
  whenNotToUse: [
    "People need to compare or scan the items: use a grid like [Integrations Section](/docs/integrations-section).",
    "Fewer than about ten items: the sphere looks sparse; use a row.",
  ],
};

export default meta;
