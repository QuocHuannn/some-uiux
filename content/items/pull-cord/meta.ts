import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pull-cord",
  title: "Pull Cord",
  description:
    "A pendant lamp that is an on/off switch. Pull the acorn on its cord: the switch resists, snaps, and the filament warms from dull red to warm white or cools to an ember, while the released cord springs back and the lamp sways. Space, Enter or a click make the same pull for you; dragging the acorn lets you feel the detent yourself.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "One prominent on/off state with a warm, physical feel: available or heads down, a studio's on-air light, night mode for a reader",
    "Smart-home and device panels where each light really is a light",
    "Playful landing pages and settings where the switch is part of the character",
  ],
  examples: [
    { title: "Pull Cord", controls: [], registry: ["pull-cord"] },
    { title: "Room lights", controls: [], registry: ["pull-cord"] },
  ],
  registry: ["pull-cord"],
  props: [
    {
      rows: [
        { name: "checked / defaultChecked", type: "boolean", default: "false", description: "Lit or dark, controlled or uncontrolled. Changing checked from outside warms or cools the filament without a pull." },
        { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called when the switch's latch trips, which is when a pull goes deep enough; a timid tug that stops short does nothing." },
        { name: "label", type: "string", description: "Accessible name of the switch. Say what the light means, not just 'Lamp'." },
        { name: "warmth", type: "number", default: "2700", description: "The lit filament's colour temperature in kelvin, from 1900 (candle) to 3200 (halogen). The bulb, the inside of the shade and the light below take its blackbody colour." },
        { name: "disabled", type: "boolean", default: "false", description: "Out of the Tab order, ignores pulls, dimmed." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style. The lamp fills its width up to 220px; set a width to make it smaller." },
      ],
    },
  ],
  handles: [
    "One role=\"switch\" with aria-checked: Space or Enter makes a full pull, held keys do not repeat it, and a click or tap anywhere on the lamp pulls too",
    "Real switch physics: the plunger's force rises to a detent and drops when the latch trips, so a hand pulling the acorn feels the snap and the lamp toggles only then",
    "The cord is a chain of springs and the lamp a damped pendulum, so a release sends a wave up the cord and a tug sideways sets the shade swaying",
    "On touch only the acorn's 44px grip takes the drag; a swipe anywhere else still scrolls the page",
    "The frame loop stops once the cord is still and the filament has settled, and sleeps off screen and in hidden tabs",
  ],
  states: [
    { state: "Pull", moves: "Acorn drops past the stop, the switch snaps, the cord springs back and swings", timing: "170ms pull, about 3 s of swing" },
    { state: "On", moves: "Filament heats through red and orange to warm white; the shade's inside and the light below take its colour", timing: "about 130ms" },
    { state: "Off", moves: "Filament cools fast, then lingers as a dull red ember", timing: "about 1 s" },
    { state: "Drag", moves: "Acorn follows the hand with a little lag under load, the lamp tilts toward the pull", timing: "live" },
    { state: "Reduced motion", moves: "Nothing swings; the switch flips and the glow steps", timing: "instant" },
  ],
  worksWith: [
    { slug: "switch", title: "Switch", note: "The everyday on/off control for settings lists." },
    { slug: "theme-toggle", title: "Theme Toggle", note: "Wire onCheckedChange to it to make the lamp switch the page theme." },
    { slug: "padlock-toggle", title: "Padlock Toggle", note: "The same kind of physical switch for a lock." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The lamp is a single focusable switch with a visible outline, and its state is announced by screen readers like any switch. The drawing is hidden from assistive technology; name the switch after what it means for people (Open for questions), because the picture of a light does not say that.",
        "The lamp works without the drag: keyboard and click both run the full pull. Under reduced motion it changes state at once with no swing.",
      ],
    },
    {
      title: "Using it as a theme switch",
      paragraphs: [
        "Keep checked in your theme state (on for light, off for dark) and apply the theme in onCheckedChange, for example with transitionTheme from Theme Toggle for a reveal. The lamp itself only reports the switch; it never changes the page by itself.",
      ],
    },
  ],
  whenToUse: ["One on/off state that deserves a moment of character, shown large enough for the lamp to read."],
  whenNotToUse: [
    "Rows of settings: use [Switch](/docs/switch).",
    "A dense toolbar or a phone header with no room for a hanging lamp: use [Theme Toggle](/docs/theme-toggle) or a switch.",
  ],
};

export default meta;
