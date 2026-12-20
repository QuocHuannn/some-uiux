import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "screensaver",
  title: "Screensaver",
  description:
    "An element that drifts across a box and bounces off its walls, now and then landing square in a corner, like an old idle screen. Each bounce is reported, so the content can change colour or count corners. It has a Pause button, holds under the pointer and on focus, and stops offscreen and in hidden tabs.",
  section: "Components",
  category: "Effects",
  usedFor: ["An away or idle state on a kiosk or a shared screen", "A playful empty state or 404 page", "A badge that wanders around a hero section"],
  examples: [{ title: "Screensaver", controls: ["Speed", "Slow Normal Fast"], registry: ["screensaver"] }],
  registry: ["screensaver"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The element that moves. It keeps its own size." },
        { name: "speed", type: "number", default: "80", description: "Px per second, the same at any frame rate." },
        { name: "angle", type: "number", default: "38", description: "Starting heading in degrees: 0 is right, 90 is down." },
        { name: "start", type: "{ x: number; y: number }", default: "{ x: 0, y: 0 }", description: "Starting place in % of the free room. The default is the top-left corner." },
        { name: "onBounce", type: "(bounce: { corner: boolean; count: number }) => void", description: "Called on every bounce. corner is true when both walls are hit in the same moment." },
        { name: "pauseOnHover", type: "boolean", default: "true", description: "Hold while a mouse or pen is over the box. Focus inside always holds it." },
        { name: "paused", type: "boolean", description: "Hold it where it is (a controlled pause). Without it, the Pause button keeps its own state." },
        { name: "controls", type: '"start" | "end" | false', default: '"end"', description: "Where the Pause button sits above the box, or false for none. Without one, give people another way to stop it." },
        { name: "controlsLabel", type: "string", default: '"screensaver"', description: 'Completes the button\'s screen-reader name: "Pause away screen".' },
        { name: "label", type: "string", description: "Names the box for screen readers." },
        { name: "className", type: "string", default: '"h-64"', description: "On the box the element moves in. Give it a height." },
      ],
    },
  ],
  handles: [
    "Reflects a step that crosses a wall, so the element always touches the wall it bounced off",
    "Keeps the element inside when the box or the element changes size",
    "Writes only a transform each frame; the content re-renders only when you change it",
    "Caps each step, so a tab that comes back does not jump",
  ],
  states: [
    { state: "Moving", moves: "Drifts in straight lines and bounces off the walls", timing: "speed px per second" },
    { state: "Pointer over, focus inside, paused", moves: "Holds where it is", timing: "until released" },
    { state: "Offscreen, hidden tab", moves: "Stops, and carries on from the same place", timing: "none" },
    { state: "Reduced motion", moves: "Still, in the middle of the box; no Pause button", timing: "none" },
  ],
  worksWith: [
    { slug: "path-marquee", title: "Path Marquee", note: "Items that follow a set curve instead of the walls." },
    { slug: "pixel-trail", title: "Pixel Trail", note: "A background that answers the pointer instead of moving by itself." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The Pause button meets WCAG 2.2.2 for motion longer than five seconds. It also holds under the pointer and while focus is inside, so a link or button in the element can be used.",
        "Moving text is hard to read: keep the element short, and keep anything people need somewhere still as well. Reduced motion sets it still in the middle.",
      ],
    },
  ],
  whenToUse: ["Idle, away and empty states where a little life helps and nothing has to be read quickly."],
  whenNotToUse: ["Anything people must click on a schedule or read in full.", "Busy pages where a moving element competes with the content."],
};

export default meta;
