import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grip-textarea",
  title: "Grip Textarea",
  description:
    "A text area with a resize corner of its own. The browser's corner is missing on phones and out of reach for the keyboard; this one takes a finger, a mouse and the arrow keys, and two quick presses fit the field to its text and back. Its three dots run together into a drop while you hold it.",
  section: "Components",
  category: "Forms",
  usedFor: ["Notes and messages whose length nobody can guess", "Prompts and templates that people read back while they write", "Forms used on tablets and phones"],
  examples: [
    { title: "Grip Textarea", controls: [], registry: ["grip-textarea"] },
    { title: "In a form", controls: [], registry: ["grip-textarea"] },
  ],
  registry: ["grip-textarea"],
  props: [
    {
      rows: [
        { name: "label / hideLabel", type: "string / boolean", default: "required / false", description: "The field's label. The grip is named after it." },
        { name: "hint / error", type: "ReactNode", description: "A line under the field. error takes its place and marks the field invalid." },
        { name: "height / defaultHeight / onHeightChange", type: "number / number / (height) => void", default: "- / 96 / -", description: "The field's height in px. Called when the grip is let go, on each key and on a fit; store it to bring the height back." },
        { name: "minHeight / maxHeight", type: "number", default: "72 / 420", description: "How far the grip goes. Longer text scrolls." },
        { name: "labels", type: "{ grip?, height?, tip? }", default: "English", description: "The grip's name, the height as it is said, and the tooltip." },
        { name: "...textarea", type: "TextareaHTMLAttributes", description: "value, onChange, name, placeholder, disabled and the rest go to the native textarea." },
      ],
    },
  ],
  handles: [
    "Fits to the text on two presses, or Enter on the grip, and goes back to the height it had on the next.",
    "Puts the height back if Escape is pressed during a drag, and leaves a dialog around it open.",
    "Keeps the grip clear of the text and gives fingers a 44px corner.",
    "Sets the text at 16px on phones, so the page does not zoom in when the field gets the focus.",
  ],
  states: [
    { state: "Held", moves: "The dots run together and lean with the pull", timing: "spring" },
    { state: "Past a limit", moves: "The field stops; the drop stretches after the hand and comes back", timing: "spring" },
    { state: "Keys, fit", moves: "The field glides to its new height", timing: "glide (about 410ms)" },
    { state: "Reduced motion", moves: "The height changes at once and the dots stay as they are", timing: "0ms" },
  ],
  worksWith: [
    { slug: "textarea", title: "Textarea", note: "Grows with the text by itself and counts characters." },
    { slug: "char-budget", title: "Char Budget", note: "Text that has to fit several places." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The grip is a separator with a value: Up and Down change the height by 16px, by 64px with Shift, Home and End go to the limits and Enter fits the text. The hint or the error is described to the field.",
      ],
    },
  ],
  whenToUse: ["People decide how much of their text they want to see.", "The page should not move while they type."],
  whenNotToUse: ["A chat box, or a field that should grow on its own: use [Textarea](/docs/textarea) with autosize."],
};

export default meta;
