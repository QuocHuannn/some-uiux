import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "proximity-text",
  title: "Proximity Text",
  description:
    "A line of type whose letters grow heavier as the pointer comes near and ease back as it moves away. It can also ripple its weight through the letters on hover and focus, or breathe in a slow endless wave. It works with your app's own font through the weight axis, and any other variable axis the font has (width, slant, optical size) can follow as well. Every letter keeps its resting width while it thickens, so the line never reflows or rewraps.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A display headline on a landing or portfolio page that answers the pointer", "An editorial index or menu where the row under the pointer comes forward", "Nav links whose letters thicken one after another on hover and focus", "A calm breathing title for a wellness, audio or meditation page"],
  examples: [
    { title: "Proximity Text", controls: ["Falloff", "Linear Tight Soft", "Tint"], registry: ["proximity-text"] },
    { title: "Index menu", controls: [], registry: ["proximity-text"] },
    { title: "Hover and breathe", controls: [], registry: ["proximity-text"] },
  ],
  registry: ["proximity-text"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The words. Screen readers hear them once, as plain text." },
        { name: "as", type: '"h1" | "h2" | "h3" | "h4" | "p" | "span" | "div"', default: '"span"', description: "The element to render, so the text keeps its role in the page outline." },
        { name: "from", type: "number", default: "400", description: "Weight at rest." },
        { name: "to", type: "number", default: "800", description: "Weight right under the pointer. A font with a weight axis moves through every value in between; a family with fixed weights steps to the nearest one it has." },
        { name: "axes", type: "{ axis: string; from: number; to: number }[]", description: 'More variation axes to drive, e.g. [{ axis: "wdth", from: 100, to: 125 }]. They only show with a font that has them; the docs site font has weight only.' },
        { name: "radius", type: "number", default: "2.4 × font size", description: "How far in px the pointer reaches." },
        { name: "falloff", type: '"linear" | "exponential" | "gaussian"', default: '"linear"', description: "How the effect fades with distance: even, tight around the pointer, or a soft bell that still reaches zero at the radius." },
        { name: "tint", type: "string", description: 'A colour the nearest letters lean toward, e.g. "var(--primary)". Default none.' },
        { name: "intro", type: "boolean", default: "true", description: "One pass across the text the first time it is mostly in view, so readers without a pointer see the effect. Never under reduced motion; skipped if the pointer is already on it. A breathing text has none." },
        { name: "trigger", type: '"pointer" | "hover" | "breathe"', default: '"pointer"', description: "What moves the letters. Pointer: distance from the pointer. Hover: while the pointer is over the text (or the link or button around it), focus is on it or a finger is down, the letters thicken one after another, and thin the same way after. Breathe: the weight swells and eases through the letters in an endless wave; pair it with a visible pause." },
        { name: "stagger", type: "number", default: "35 hover, 110 breathe", description: "Ms between one letter and the next for hover and breathe." },
        { name: "period", type: "number", default: "2800", description: "Ms for one breath, rest to peak and back." },
        { name: "paused", type: "boolean", default: "false", description: "Puts every letter at rest and stops following the pointer (or breathing)." },
        { name: "ref", type: "Ref<{ sweep(): void }>", description: "sweep() runs one pass across the text, e.g. from a button. It plays under reduced motion too, because someone asked for it and only the weights change." },
        { name: "className / style", type: "-", description: "On the root. Set the size, leading and colour here." },
      ],
    },
  ],
  handles: [
    "Eases every letter toward a weight set by its distance from the pointer, about 70ms behind, so the swell feels liquid rather than stepped",
    "Starts reacting before the pointer is on the text, because it follows the pointer across the page while the text is on screen",
    "Gives back each letter's extra width through letter spacing in step with its weight, so the line never reflows, rewraps or grows past its box",
    "Follows a finger dragged along the text on touch screens, leaves vertical swipes to the page, and lets the letters settle when the finger lifts",
    "Runs a frame loop only while a letter is still moving toward its weight, so a parked pointer costs nothing, and stops offscreen and in hidden tabs",
    "Wraps Chinese, Japanese and Thai lines between characters like plain text, and sweeps a right-to-left line from its own start",
  ],
  states: [
    { state: "At rest", moves: "Every letter at the resting weight", timing: "none" },
    { state: "Pointer near", moves: "Letters within reach thicken by distance", timing: "follows within about 70ms" },
    { state: "Pointer leaves", moves: "Letters ease back to the resting weight", timing: "about 300ms" },
    { state: "First view (intro)", moves: "One pass from the start of the text to its end", timing: "1.1s, once" },
    { state: "Hover or focus (trigger hover)", moves: "Letters thicken one after another; leaving thins them in the same order", timing: "stagger per letter, each about 150ms" },
    { state: "Breathe", moves: "A swell of weight travels through the letters and eases back, without end", timing: "period (2.8s), stagger per letter" },
    { state: "Reduced motion", moves: "Every letter at rest; the pointer, hover, breath and intro do nothing, a sweep() from a button still passes", timing: "none (sweep 1.1s)" },
    { state: "Paused, offscreen, hidden tab", moves: "Every letter at rest", timing: "none" },
  ],
  worksWith: [
    { slug: "wave-text", title: "Wave Text", note: "Letters that ride a springy wave instead of changing weight." },
    { slug: "animated-underline", title: "Animated Underline", note: "A quieter hover cue for links beside a display line." },
  ],
  notes: [
    {
      title: "Fonts",
      paragraphs: [
        "The weight axis works with any font your app already uses: a variable family moves smoothly, and a family with fixed weights steps between the ones you load. Nothing is bundled and no font is downloaded by the component.",
        "To drive width, slant or optical size, set the text in a variable font that has those axes, such as one of the many open-licence variable families, and pass them in axes.",
        "Breathe and hover use the same axes. Without a variable font they fall back to the weights the family has, so a breath steps between Regular and Bold instead of swelling; load a variable family for the smooth version.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers hear the text once from a visually hidden copy; the per-letter spans are hidden from them, so no one hears the word spelled out. Selecting and copying takes the visible letters.",
        "The effect is decoration: nothing depends on it. Under reduced motion the letters stay at rest and the intro does not play; a Sweep button still works, since the letters only change weight and none of them moves.",
        "A breathing line moves for longer than five seconds, so give it a visible pause (paused), as the example does. It stops offscreen and in hidden tabs. Hover also answers keyboard focus on the link around the text.",
      ],
    },
  ],
  whenToUse: ["One display line or a short list of large words where a playful response to the pointer adds character."],
  whenNotToUse: [
    "Body copy or anything people read at length; weight that shifts under the pointer slows reading.",
    "Text that must change on its own, without a pointer: use [Wave Text](/docs/wave-text) or [Text Animate](/docs/text-animate).",
  ],
};

export default meta;
