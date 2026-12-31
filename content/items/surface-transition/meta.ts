import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "surface-transition",
  title: "Surface Transition",
  description:
    "Swaps what a card shows through a material. As electronic paper, a band of ink and blank paper runs over the card in square cells and leaves the new view behind it. As fire, the old view browns, chars and burns away from the place that was pressed, with a thin bright edge and a few sparks. As a picture tube, the old view falls into a bright line and a dot, and the new one opens out of it. Both views are the real page, not pictures of it, and the new one takes focus from the first moment. Changing your mind midway plays it back from where it is.",
  section: "Components",
  category: "Effects",
  usedFor: ["A room panel, badge or label that behaves like electronic paper", "A one-time note, code or draft that is destroyed on purpose", "The step in a flow where one card replaces another for good"],
  examples: [
    { title: "Surface Transition", controls: ["Material", "Dither Ember Signal"], registry: ["surface-transition"] },
    { title: "Burn after reading", controls: [], registry: ["surface-transition"] },
    { title: "Change it midway", controls: ["Slow, to interrupt it", "onDone"], registry: ["surface-transition"] },
  ],
  registry: ["surface-transition", "shader-canvas"],
  props: [
    {
      rows: [
        { name: "transitionKey", type: "string | number", description: "The key of the view on show. A new key plays the change; the same key never does, however often the content updates." },
        { name: "children", type: "ReactNode", description: "The current view. A view with its own frame (border, background, radius) burns or refreshes with it; otherwise give the frame to the component and only the content changes." },
        { name: "variant", type: '"dither" | "ember" | "signal"', default: '"dither"', description: "An electronic-paper refresh, fire, or a picture tube that switches over. A new variant counts from the next change." },
        { name: "origin", type: '"press" | "center" | "top" | "bottom" | "left" | "right" | { x, y }', description: 'Where the edge starts. "press" is the last press anywhere on the page (Enter and Space count), brought to the nearest point of the card. Left out: "top" for dither, "press" for ember. A tube always works from its middle.' },
        { name: "duration", type: "number", description: "Ms for the whole change. Left out: 900 for dither, 1500 for ember, 1000 for signal." },
        { name: "color", type: "string", description: 'The ink, the fire or the beam: a theme token such as "primary", or any CSS colour. Left out: "foreground", a warm orange, a cold blue.' },
        { name: "ground", type: "string", default: '"card"', description: "The blank paper between the two views. Dither only." },
        { name: "grain", type: "number", default: "3", description: "The size of a cell in px, 1 to 12. Dither only." },
        { name: "disabled", type: "boolean", default: "false", description: "Swaps at once. announce and onDone still follow." },
        { name: "announce", type: "string", description: "Said by screen readers when the new view is in place. Left out, nothing is announced." },
        { name: "onDone", type: "(key) => void", description: "Called with the key of the view that is now alone on show." },
        { name: "...div props", type: "HTMLAttributes<HTMLDivElement>", description: "On the box. Its radius shapes the material." },
      ],
    },
  ],
  handles: [
    "Cuts the old and the new view along the same moving edge, so neither shows through the other, even when they have no background",
    "Going back midway plays the change back from where it is; a third view starts its own change over the one still running",
    "Keeps the state of a view you come back to midway, and gives focus back to the control that had it",
    "Eases the box to the new height: at once for a taller view, near the end for a shorter one",
    "Makes its canvas on the first change, or on hover and focus just before, and lets it go five seconds after the last one, so a page can hold many of these",
    "Skips the transition for a card that is off screen or in a hidden tab, and finishes at once when it is scrolled away",
  ],
  states: [
    { state: "First render, same key", moves: "Nothing", timing: "none" },
    { state: "Dither", moves: "The old view fills with ink cells, the ink turns to paper, the paper thins out over the new view and a few cells click off", timing: "900ms" },
    { state: "Ember", moves: "Browning, char, a bright edge and rising sparks open out from the press", timing: "1500ms, then up to a second of sparks" },
    { state: "Signal", moves: "Scan lines, the old view falls into a line and a dot, the new one opens out of it and steadies", timing: "1000ms" },
    { state: "Back midway", moves: "The newest change runs back, a little quicker", timing: "what is left of it, at 1.5 times the pace" },
    { state: "No WebGL2, or the graphics context is lost", moves: "A crossfade", timing: "180ms" },
    { state: "Reduced motion", moves: "A crossfade, no material", timing: "180ms" },
  ],
  worksWith: [
    { slug: "wave-reveal", title: "Wave Reveal", note: "The celebratory version: a wave of colour and light." },
    { slug: "pixel-wave", title: "Pixel Wave", note: "The quiet version: a field of dots, no canvas shader." },
    { slug: "shader-canvas", title: "Shader Canvas", note: "Installed with it: the mount that draws the materials." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The leaving view is inert and hidden from assistive technology from the first frame. When focus was in it, focus moves to the element marked data-autofocus in the new view, else to the view itself; focus elsewhere on the page is left alone.",
        "Nothing is announced unless you pass announce, because a change the reader asked for and lands in needs no comment. Pass it when the outcome matters and focus stays outside the card.",
        "The material is decoration and hidden from assistive technology. Each change passes over the card once. Signal has one short bright moment in the middle and does not repeat.",
      ],
    },
  ],
  whenToUse: ["A change that means something: a state that flips, a thing that is destroyed, a card that becomes another card.", "A product with a physical side, where the screen should feel like paper, ink or an old set."],
  whenNotToUse: ["Changes people make many times a minute: a plain swap is kinder.", "A success moment that should feel bright: use [Wave Reveal](/docs/wave-reveal)."],
};

export default meta;
