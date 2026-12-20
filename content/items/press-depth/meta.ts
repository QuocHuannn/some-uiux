import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "press-depth",
  title: "Press Depth",
  description:
    "A physical press for any control. Wrapped in PressDepth, a button, a toggle or a card stands on a thin plinth and sinks onto it while it is held, leaning a few degrees toward the spot the finger or pointer landed, then springs back when released. Sliding off while still holding lifts it again, as a real key does, and sliding back presses it. Space and Enter press it from the keyboard, disabled controls stay flat, and the control inside keeps its own role, focus ring and click handling. usePressDepth gives the same press state to a surface you draw yourself.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "A primary action that should feel deliberate: Ring, Start, Pay",
    "Choice cards and tiles that should answer the finger on a touch screen",
    "Keypads, soundboards and other playful controls where tactile feedback is part of the fun",
  ],
  examples: [
    { title: "Press Depth", controls: ["Depth", "2px 3px 5px", "Tilt", "On Off"], registry: ["press-depth", "button"] },
    { title: "Pressable cards", controls: [], registry: ["press-depth"] },
  ],
  registry: ["press-depth"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "The control. Its events bubble to the wrapper, which never adds a role or a tab stop of its own." },
        { name: "depth", type: "number", default: "3", description: "How far it sinks, px. The plinth shows this much under the control at rest, and the wrapper reserves the space so nothing below moves." },
        { name: "tilt", type: "number", default: "6", description: "Most degrees it leans toward the press point; 0 for a straight press. Keyboard presses never lean." },
        { name: "radius", type: "number", default: "9", description: "The plinth's corner radius, px. Match the control: 8 for a small Button, 10 for a large one." },
        { name: "tone", type: '"neutral" | "accent"', default: '"neutral"', description: "A grey plinth, or a deep shade of the accent for a primary button." },
        { name: "block", type: "boolean", default: "false", description: "Fill the container's width, for full-width buttons and cards." },
        { name: "disabled", type: "boolean", default: "false", description: "No press at all. A disabled or aria-disabled control inside is skipped on its own." },
        { name: "onPressStart / onPressEnd", type: "() => void", description: "For a sound or a haptic tick on press and release." },
      ],
    },
    {
      title: "usePressDepth(options)",
      rows: [
        { name: "options", type: "{ disabled, onPressStart, onPressEnd }", description: "As on the component." },
        { name: "returns", type: "{ pressed, origin, ref, bind }", description: "Spread `bind` on your element and give it `ref`; `origin` runs from -1 to 1 on each axis from where the pointer landed, null for a key press." },
      ],
    },
  ],
  handles: [
    "Works around any control without owning it: the button inside still fires its click, keeps its focus ring and its accessible name.",
    "While a pointer is held, the press follows it on the window, so dragging off the control lifts it and dragging back presses it; a touch that turns into a scroll cancels the press.",
    "Space and Enter press it from the keyboard, straight down; a space typed into a field inside a pressable card does not.",
    "Disabled and aria-disabled controls never press, and disabling mid-press releases.",
    "Tabbing away releases a key press, and switching tabs or leaving the window releases any press, so a control never sticks down; a pointer press that moves focus inside the wrapper (from a card's field to its button) carries on.",
    "Only transform moves: the press is quick and plain, the release springs a touch past rest.",
  ],
  states: [
    { state: "Press", moves: "Sinks by its depth onto the plinth and leans toward the press point", timing: "90ms, ease out" },
    { state: "Release", moves: "Rises back with a small overshoot", timing: "260ms, spring" },
    { state: "Slide off while held", moves: "Rises as if released; sliding back presses again", timing: "260ms / 90ms" },
    { state: "Reduced motion", moves: "Drawn sunk while held and raised after, with no travel and no lean", timing: "0ms" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "The usual control to wrap; pass tone=\"accent\" for the primary variant." },
    { slug: "hold-button", title: "Hold Button", note: "When the press must be held to confirm, not just felt." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The press is decoration: the wrapper is a plain span with no role, so screen readers meet the control inside exactly as it is. It never delays or blocks the control's own click, keyboard activation or focus ring.",
      ],
    },
  ],
  whenToUse: ["A few controls per screen that deserve a tactile answer, especially on touch screens where hover gives no feedback."],
  whenNotToUse: [
    "Every button in a dense toolbar or form: the extra height and motion add noise. Plain [Button](/docs/button) already scales slightly on press.",
    "Actions that need a confirmation step: use [Hold Button](/docs/hold-button) or a two-step button.",
  ],
};

export default meta;
