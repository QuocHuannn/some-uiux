import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "elastic-line",
  title: "Elastic Line",
  description:
    "A divider that behaves like a taut string. Bring the pointer to it and it bends to follow; pull too far, or move away, and it snaps free and wobbles back to straight. A quick swipe across it plucks it, and so does a tap on a touch screen. It draws itself in from the start the first time it scrolls into view.",
  section: "Components",
  category: "Effects",
  usedFor: ["A section break on an editorial or portfolio page", "A divider between two columns of a comparison or a before and after", "A small moment of play on a landing page that asks nothing of the reader"],
  examples: [
    { title: "Elastic Line", controls: ["Tension", "Loose Taut"], registry: ["elastic-line"] },
    { title: "Vertical", controls: [], registry: ["elastic-line"] },
  ],
  registry: ["elastic-line"],
  props: [
    {
      rows: [
        { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "A vertical line needs a height on the root." },
        { name: "grab", type: "number", default: "8", description: "How close in px the pointer must come before the line catches it." },
        { name: "release", type: "number", default: "56", description: "How far in px it can be pulled before it lets go; never more than 80% of half the root's depth." },
        { name: "thickness", type: "number", default: "1", description: "Stroke width in px." },
        { name: "spring", type: "{ stiffness: number; damping: number; mass?: number; rest?: number }", default: "{ stiffness: 320, damping: 7 }", description: "The spring it snaps back on. Lower damping wobbles longer; higher stiffness wobbles faster." },
        { name: "draw", type: "boolean", default: "true", description: "Draw the line in from its start the first time it is mostly in view. Under reduced motion it is simply there." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the line straight and stops reacting." },
        { name: "ref", type: "Ref<{ pluck(at?: number, strength?: number): void }>", description: "pluck() sets it swinging from code or a button: at is where along it (0 to 1), strength the pull in px. Under reduced motion it bows once, half as far, and comes back without a wobble." },
        { name: "className / style", type: "-", description: "On the root. Its height (horizontal) or width (vertical) is the room the line bends in; the line takes the text colour. Default h-12 and text-border." },
      ],
    },
  ],
  handles: [
    "Bends one quadratic curve so it passes under the pointer while held, and lets go past the release distance or when the pointer leaves",
    "Snaps back on a closed-form spring that starts at rest, so the wobble looks the same at any frame rate and repeated pulls never pump it up",
    "Turns a crossing too quick to catch into a pluck sized by the pointer's speed, instead of ignoring it",
    "Plucks where a finger taps on touch screens and keeps vertical page scrolling there",
    "Draws in a box measured in px, so the stroke never stretches, and runs frames only while the line moves",
  ],
  states: [
    { state: "First view", moves: "The line draws in from its start", timing: "700ms, once" },
    { state: "Held", moves: "The curve follows the pointer", timing: "every frame" },
    { state: "Released or plucked", moves: "Swings through straight a few times and settles", timing: "about 1.2s (loose)" },
    { state: "Reduced motion", moves: "Straight; no draw-in and no pointer response. pluck() from a button bows it once and back, no wobble", timing: "none (pluck about 0.6s)" },
    { state: "Paused, offscreen, hidden tab", moves: "Straight and still", timing: "none" },
  ],
  worksWith: [
    { slug: "proximity-text", title: "Proximity Text", note: "A headline that answers the same pointer above the line." },
    { slug: "separator", title: "Separator", note: "The plain divider for everywhere the play would distract." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The root is a separator with its orientation, so assistive technology reads a section break; the drawing is hidden from it. The line never takes focus: it carries no information and no action. Use the pluck() handle if a button should set it moving.",
      ],
    },
  ],
  whenToUse: ["A divider in a quiet, spacious layout where a little play suits the tone."],
  whenNotToUse: ["Dense interfaces, lists and forms, where a moving rule pulls the eye: use [Separator](/docs/separator)."],
};

export default meta;
