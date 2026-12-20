import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "wave-reveal",
  title: "Wave Reveal",
  description:
    "Carries one view of a card into the next on a wave of colour. The card draws in slightly toward the press as light gathers there, then a soft front rolls across, swelling the content under it, throwing a few sparks and leaving a glow along the edges that fades. The front rises as a wide arc, sweeps sideways or opens as a ring. The new view is live from the first frame, and reduced motion gets a plain crossfade.",
  section: "Components",
  category: "Effects",
  usedFor: ["The moment a site goes live, a plan is upgraded or an order is placed", "Moving between steps of a short setup card", "A celebratory confirmation that replaces the form it came from"],
  examples: [
    { title: "Wave Reveal", controls: ["Front", "Rise Sweep Ring"], registry: ["wave-reveal"] },
    { title: "Steps", controls: [], registry: ["wave-reveal"] },
  ],
  registry: ["wave-reveal"],
  props: [
    {
      rows: [
        { name: "view", type: "string", description: "The key of the view on show. A new key plays the wave from the old view to children; the same key never plays." },
        { name: "children", type: "ReactNode", description: "The current view. It is live and interactive from the first frame; the leaving copy above it is inert." },
        { name: "front", type: '"rise" | "sweep" | "ring"', default: '"rise"', description: "A wide arc travelling up, a tall arc travelling sideways, or an ellipse opening outward." },
        { name: "origin", type: '"press" | "center" | { x, y }', default: '"press"', description: "Where the wave starts: the last press inside (Enter or Space on a focused control counts), the centre, or a point in the box's px. With no recent press, rise starts at the bottom edge, sweep at the left edge and ring in the centre." },
        { name: "duration", type: "number", default: "1600", description: "Ms for the front to cross the card. A 420ms gather comes first and the edge glow fades for 900ms after." },
        { name: "colors", type: "string[]", default: "amber, blue, pink, peach, cyan", description: "Colours of the wave and its edge glow, any CSS colours." },
        { name: "distortion", type: "number", default: "26", description: "How far in px the front swells the content under it. 0 turns the swell off." },
        { name: "holdSize", type: "boolean", default: "false", description: "Keeps the box at the taller of the two views after the wave. While a wave runs the box always holds the taller one." },
        { name: "disabled", type: "boolean", default: "false", description: "Swaps views at once, with no wave and no crossfade." },
        { name: "onSettled", type: "(view: string) => void", description: "Called with the old view's key when it is gone." },
        { name: "...div props", type: "HTMLAttributes<HTMLDivElement>", description: "On the box, which clips the wave: give it the card's radius, border and background." },
      ],
    },
  ],
  handles: [
    "Plays the wave whenever view changes, from the press that caused it, and always ends on the view the props say, even when the key changes again mid-wave",
    "Masks both views with the same moving front, so the old and the new never show through each other",
    "Keeps the new view live from the first frame and moves focus into it (to data-autofocus, else the view) when focus was in the old one",
    "Holds the taller of the two views while it plays, so nothing under the card jumps",
    "Draws its lens and ripple maps once per page and drives every layer from one capped clock, so a hidden tab resumes where it left off",
  ],
  states: [
    { state: "First render, same key", moves: "Nothing", timing: "none" },
    { state: "Gather", moves: "The card draws in toward the source; light and small dots collect there", timing: "420ms" },
    { state: "Travel", moves: "The front crosses with its colour band, a white core, sparks and the swell", timing: "duration (1600ms)" },
    { state: "Linger", moves: "The glow on the edges fades", timing: "900ms" },
    { state: "Reduced motion", moves: "A plain crossfade, no colour", timing: "180ms" },
  ],
  worksWith: [
    { slug: "pixel-wave", title: "Pixel Wave", note: "The same view-to-view change, told in a field of pixel dots; same props." },
    { slug: "confetti", title: "Confetti", note: "For a celebration that should leave the card itself alone." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The leaving view is inert and hidden from assistive technology the moment the wave starts, and focus inside it moves to the new view. Announce the outcome yourself in the new view (a heading, or a live region for an async result); the wave is decoration.",
        "Under reduced motion there is no colour, swell or scale, only a short crossfade.",
      ],
    },
  ],
  whenToUse: ["A rare, meaningful change of state in one card, where a moment of delight fits: published, upgraded, done."],
  whenNotToUse: [
    "Frequent or small changes such as a count or a toggle: use [Animated Number](/docs/animated-number) or a plain swap.",
    "A quieter brand or a dense tool: use [Pixel Wave](/docs/pixel-wave), which changes the same way with less colour.",
  ],
};

export default meta;
