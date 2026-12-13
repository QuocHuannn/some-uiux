import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "signature-pad",
  title: "Signature Pad",
  description: "Sign with a mouse, pen or finger in smooth strokes that thin with speed and follow pen pressure. Undo, redo and clear, a Type tab for keyboard users, and export to PNG or SVG.",
  section: "Components",
  category: "Forms",
  usedFor: ["Approving a budget, a contract or a run", "Consent and terms in an onboarding form", "Delivery or hand-over confirmation on a phone", "Initials on a review step"],
  examples: [
    { title: "Signature Pad", controls: ["Save signature", "Download PNG", "Download SVG"], registry: ["signature-pad"] },
    { title: "In a form", controls: [], registry: ["signature-pad"] },
    { title: "Read only, disabled and ink", controls: [], registry: ["signature-pad"] },
  ],
  registry: ["signature-pad"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "SignatureStroke[]", description: "Drawn strokes. Compared by content, so a copy of the same value keeps undo." },
        { name: "onValueChange", type: "(strokes) => void", description: "Once per finished stroke, and on undo, redo and clear; never per pointer move." },
        { name: "allowTyped", type: "boolean", default: "true", description: "Shows Draw and Type, so people who cannot draw can type their name." },
        { name: "mode / defaultMode / onModeChange", type: '"draw" | "type"', default: '"draw"', description: "Which method is showing." },
        { name: "typedName / defaultTypedName / onTypedNameChange", type: "string", description: "The typed name in Type mode." },
        { name: "label", type: "string", default: '"Signature"', description: "Accessible name of the pad and of the typed-name field." },
        { name: "placeholder", type: "ReactNode", default: '"Sign here"', description: "Shown in the empty pad." },
        { name: "color", type: "string", description: "Ink colour, var() included. Unset, the ink follows the text colour; exports default to black." },
        { name: "minWidth / maxWidth", type: "number", default: "0.8 / 3.2", description: "Ink width range in px. Equal values draw a constant line." },
        { name: "smoothing", type: "number", default: "0.5", description: "0 is raw input; higher trades a little lag for smoother curves." },
        { name: "height", type: "number", default: "160", description: "Height of the pad in px. The width follows its container." },
        { name: "disabled / readOnly / invalid", type: "boolean", description: "No input and dimmed, shown but locked, or the red ring." },
        { name: "name", type: "string", description: "Submits the signature with a form as an SVG data URL, empty when unsigned." },
        { name: "apiRef", type: "Ref<SignaturePadHandle>", description: "signature, isEmpty, clear, undo, redo, toSVG, toDataURL and toBlob for code outside the pad." },
      ],
    },
  ],
  handles: [
    "Mouse, pen and touch: pen pressure sets the width; without pressure the line thins as it speeds up",
    "Fast pens: coalesced pointer samples keep curves round",
    "A palm resting on a tablet: a pen landing mid-stroke replaces the touch stroke, and a cancelled pointer is dropped",
    "Sharp turns: strokes split at corners so the outline never pinches",
    "A pad that gets narrower (a phone turned, a panel resized): the signature scales to fit instead of being cut off",
    "Page scroll and long-press menus never start while drawing",
    "Undo and redo history of 100 steps, with Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z or Ctrl+Y",
    "Exports cropped to the ink with padding, black on transparent, white behind JPEG",
    "Clear turns itself off on an empty pad without losing keyboard focus",
  ],
  states: [
    { state: "Empty", moves: "Sign here and a dashed signing line", timing: "none, at once" },
    { state: "Drawing", moves: "The stroke follows the pointer each frame; the placeholder hides", timing: "every animation frame" },
    { state: "Typed", moves: "The name appears on the signing line in a handwriting face", timing: "none, at once" },
    { state: "Invalid", moves: "The red ring of a field", timing: "180ms, ease out" },
    { state: "Read only / disabled", moves: "Read only keeps the ink sharp with tools off; disabled dims the whole pad", timing: "none, at once" },
    { state: "Reduced motion", moves: "Nothing animates; strokes still draw as you move", timing: "0ms" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Save, download or submit the signature." },
    { slug: "segmented-control", title: "Segmented control", note: "The Draw and Type switch under the pad." },
    { slug: "dialog", title: "Dialog", note: "Ask for a signature at the moment of approval." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Drawing needs a pointer, so the pad offers Type: choose it with the arrow keys in the Draw and Type switch, then type your name into the field that appears. Undo, Redo and Clear are buttons in the Tab order, and Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z and Ctrl+Y work while focus is anywhere in the pad.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The pad is an image named by label, with its state in the name (empty, signed, or the typed name) and the instructions as its description. The tool buttons have names and stay focusable when they turn off.",
        "A typed name is a signature in its own right for many forms; check what your use case requires before you rely on either method alone.",
      ],
    },
  ],
  whenToUse: ["A step where a person confirms by signing, on any device.", "Forms that must accept both drawn and typed signatures."],
  whenNotToUse: [
    "A plain confirmation where a checkbox or a button is enough: use [Checkbox](/docs/checkbox) or [Hold button](/docs/hold-button).",
    "Free drawing or annotation on a canvas: a signature pad keeps one ink and no tools.",
  ],
};

export default meta;
