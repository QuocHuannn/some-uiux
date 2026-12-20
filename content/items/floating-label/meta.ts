import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "floating-label",
  title: "Floating Label",
  description:
    "A text field whose label never goes away. At rest the label sits where the value will be typed; when the field takes focus or holds a value, it glides up and shrinks to the field's top edge, or out of the field into a line kept free above it, so the label, a placeholder and the value each have their own room. The raised state comes from CSS, so autofill, a value from the server and a controlled value are drawn right on the first paint. A reserved line under the field swaps the hint for an error without moving the rest of the form.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Compact sign-up, checkout and booking forms where a separate label row would cost too much height",
    "Fields that keep their name visible while a placeholder shows an example of the format",
    "Settings forms that open prefilled, where every label must still be readable",
  ],
  examples: [
    { title: "Floating Label", controls: ["Placement", "Inside Above", "Fields", "Enabled Disabled", "Demo"], registry: ["floating-label"] },
    { title: "Prefilled, with a control at the end", controls: [], registry: ["floating-label", "button"] },
  ],
  registry: ["floating-label"],
  props: [
    {
      rows: [
        { name: "label", type: "string", default: "required", description: "The field's name. It is a real <label>, so pressing it focuses the field." },
        { name: "placement", type: '"inside" | "above"', default: '"inside"', description: "Inside: a 52px field and the label rises to its top edge. Above: a 40px field (44px on touch) and the label rises into a 24px line kept free above it." },
        { name: "value / defaultValue", type: "string", description: "Controlled or uncontrolled, like a native input. Either one present on first paint draws the label raised." },
        { name: "onChange", type: "(value, event) => void", description: "The new value first, then the native event." },
        { name: "placeholder", type: "string", description: "An example of the format. Shown only while the field has focus and is empty, so it never sits under the resting label." },
        { name: "hint", type: "ReactNode", description: "One line under the field, linked with aria-describedby." },
        { name: "error", type: "ReactNode | true", description: "Marks the field invalid: red ring and label, aria-invalid, and the message in the hint's place. `true` marks it without a message." },
        { name: "maxLength", type: "number", description: "Adds a counter on the reserved line; its width is held for the longest count so the hint does not jitter." },
        { name: "end", type: "ReactNode", description: "A control inside the field's end edge, such as a reveal button. The value and the label keep clear of it." },
        { name: "required / disabled", type: "boolean", description: "Passed to the input. Required adds a quiet asterisk that screen readers skip, since the input already says required." },
        { name: "inputRef", type: "Ref<HTMLInputElement>", description: "The native input, for focusing the first invalid field on submit." },
        { name: "...rest", type: "input attributes", description: "type, name, autoComplete, inputMode, pattern and the rest go to the native input." },
      ],
    },
  ],
  handles: [
    "The label is never removed or replaced by the placeholder, so a filled field still says what it holds.",
    "Raised means focused, holding a value or autofilled, read with CSS selectors on the input itself: browser autofill, server-rendered values and controlled updates need no JavaScript and never flash from the resting position.",
    "The placeholder stays transparent until the field has focus, so the resting label and an example never overlap.",
    "The hint line is always reserved; an error replaces it in place, so the next field does not move when one turns red.",
    "Long labels truncate inside the field at rest and use the extra width the shrink frees once raised; an `end` control is kept clear of both.",
    "Right-to-left pages mirror the position and the shrink origin.",
  ],
  states: [
    { state: "Focus or value", moves: "The label glides up and shrinks to 80% (86% above the field) from its starting corner; its colour deepens", timing: "410ms, glide" },
    { state: "Leave an empty field", moves: "The label glides back down into the field", timing: "410ms, glide" },
    { state: "Placeholder", moves: "Fades in once the field has focus", timing: "180ms" },
    { state: "Error", moves: "Ring and label turn red; the message takes the hint's line", timing: "180ms" },
    { state: "Reduced motion", moves: "The label is simply drawn in its raised or resting place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "A label above the field with help, validation timing and custom controls." },
    { slug: "input", title: "Input", note: "The plain field, with sizes, prefixes and suffixes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The label is a native <label> tied to the input, so its name never depends on the placeholder. Hint, error and the character count are read through aria-describedby; the visible counter is a decorative copy of a sentence such as \"12 of 80 characters\".",
        "Moving the label is decoration only: nothing about the field's name or order changes, and reduced motion removes the glide.",
      ],
    },
  ],
  whenToUse: ["Short forms where vertical space is tight but every field must keep its name visible after it is filled."],
  whenNotToUse: [
    "Long or complex forms with help text and groups of controls: a label above each field reads faster, use [Form Field](/docs/form-field).",
    "Fields that need a prefix, a size scale or a keyboard shortcut: use [Input](/docs/input).",
  ],
};

export default meta;
