import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "holo-card",
  title: "Holo Card",
  description:
    "A single collectible card that tips in 3D to face the pointer while a band of foil colours, a glare and a patch of sparkle follow the angle and its shadow slides the opposite way. Press it, or focus it and hit Enter, and it turns over on a springy half turn to show its back. Phones lean it by finger drag or by the device's own tilt.",
  section: "Components",
  category: "Effects",
  usedFor: ["Membership or subscription cards on an account page", "Badges and milestones people like to share", "Revealing a reward, a pass or a gift card"],
  examples: [
    { title: "Holo Card", controls: ["Side", "Front Back", "Lean", "Gentle Default Steep", "Foil", "Soft Full"], registry: ["holo-card", "segmented-control"] },
    { title: "Tilt only", controls: [], registry: ["holo-card"] },
  ],
  registry: ["holo-card"],
  props: [
    {
      rows: [
        { name: "front", type: "ReactNode", description: "Required. Design it to fill the whole face: corners get rounded off by the card and the foil lies on top." },
        { name: "back", type: "ReactNode", description: "The reverse. With it the card is a toggle button that turns over; without it the card only leans and takes no focus." },
        { name: "flipped / defaultFlipped", type: "boolean", default: "- / false", description: "Which side shows. Pass flipped to own the state, or defaultFlipped for the side on first render." },
        { name: "onFlippedChange", type: "(flipped: boolean) => void", description: "Fires on every turn: a click, a tap, Enter or Space. A controlled card turns when you pass the new value back." },
        { name: "maxTilt", type: "number", default: "12", description: "The steepest lean in degrees, reached at the card's edges." },
        { name: "intensity", type: "number", default: "1", description: "Foil, glare and sparkle strength, 0 to 1. Lower it for light card stock." },
        { name: "gyroscope", type: "boolean", default: "true", description: "On touch screens the card follows the device's tilt where the browser reports it. Safari on iOS asks for permission on the first tap." },
        { name: "label", type: "string", description: "Accessible name; without it, screen readers read the visible side's text. With it, the side that is showing becomes the button's description, so the back stays readable." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. The width caps at 288px by default and the height follows the 63:88 playing-card shape. Set --su-holo-card-r for the corner radius (22px)." },
      ],
    },
  ],
  handles: [
    "Two springs drive it: a slightly bouncy one tips the card, and a slower one carries the foil and glare, so the light lags a beat",
    "A press on the left half spins it leftward and on the right half rightward (keys spin rightward); a second press mid spin reverses from the current angle and keeps the speed",
    "The foil band sweeps across both faces while the card is edge-on, and on the back the light lands mirrored, as it would on a real card",
    "A finger drag across the card leans it while vertical swipes still scroll the page; a drag never counts as a tap, so it does not turn the card",
    "Every frame writes transforms and opacity straight to the layers from one animation loop that sleeps whenever the springs are at rest; React renders only when the card turns",
    "The hidden side is aria-hidden and inert, so screen readers and Tab only meet the side that is showing",
  ],
  states: [
    { state: "Pointer over the card", moves: "Leans toward the pointer, lifts 3.5%, foil, glare and sparkle brighten, shadow slides the other way", timing: "spring" },
    { state: "Pointer leaves", moves: "Settles flat with a small overshoot; the foil dims to its resting glow", timing: "spring" },
    { state: "Turn", moves: "Half a turn with a little bounce; the foil sweeps across mid spin", timing: "spring, about 0.7s" },
    { state: "Reduced motion", moves: "No lean, spin or sparkle; the faces cross-fade", timing: "220ms" },
    { state: "Reduced transparency or forced colours", moves: "Foil and sparkle layers are removed", timing: "none" },
  ],
  worksWith: [
    { slug: "holographic-sheen", title: "Holographic Sheen", note: "The flat foil finish for badges, plan cards and passes that stay in a list." },
    { slug: "parallax-card", title: "Parallax Card", note: "A quieter lean with layered depth for ordinary content cards." },
    { slug: "fan-stack", title: "Fan Stack", note: "Several cards held as a hand rather than one hero card." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Given a back, the whole card becomes a single button (aria-roledescription \"flip card\", aria-pressed true while the back shows), a short hint through aria-describedby, and the kit's focus ring. Enter and Space turn it. Keep the faces free of links and buttons, because the whole card is the control.",
        "Without a back it is a group (named when you pass label) and adds no tab stop. The light layers and the floor shadow are pure decoration, hidden from assistive tech.",
      ],
    },
    {
      title: "Designing the faces",
      paragraphs: [
        "Draw each face as a full-bleed picture; the card rounds the corners for you. The foil reads strongest over deep, saturated colours, so turn intensity down for pale designs. Keep one or two of these on a screen, not a grid: each face carries three blended layers.",
      ],
    },
  ],
  whenToUse: ["A page with one star object, such as a pass people just earned or a reward they unlocked.", "A card people will want to play with and screenshot."],
  whenNotToUse: [
    "Lists or grids of cards: use [Parallax Card](/docs/parallax-card) or [Holographic Sheen](/docs/holographic-sheen).",
    "Text people must read closely: the light passes over the content.",
  ],
};

export default meta;
