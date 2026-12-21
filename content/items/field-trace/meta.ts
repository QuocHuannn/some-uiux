import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "field-trace",
  title: "Field Trace",
  description:
    "Shows where a blocked form still needs work. When a submit fails, thin lines draw from the submit button around the edge of the form to every field that is wrong, each ending in a small dot beside its control. A line pulls back the moment its field is fixed, and re-routes when an error message or a resize moves the layout. It only decorates: each field keeps its own error text and aria-invalid.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Long or scrolled forms where the error under one field is easy to miss from the submit button",
    "Booking, checkout and sign-up cards that stay compact and need one glance to show what blocks them",
    "Settings forms that validate on save and want to point back at the fields, not list them in a banner",
  ],
  examples: [{ title: "Field Trace", controls: ["Side", "Alternate Start End"], registry: ["field-trace", "form-field", "input", "button"] }],
  registry: ["field-trace"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "The form. Put `data-trace-origin` on the submit control and `data-trace-target=\"<id>\"` on the element each line should end beside (a wrapper around the control works well)." },
        { name: "targets", type: "readonly string[]", default: "required", description: "Ids of the fields to point at, in the order the lines should draw. Pass the fields that are invalid after a submit attempt; an empty list draws nothing." },
        { name: "side", type: '"alternate" | "start" | "end"', default: '"alternate"', description: "Which edge the lines run along. alternate switches edge field by field so neighbouring lines never cross; start and end follow the writing direction." },
        { name: "gutter", type: "number", default: "24", description: "Inline padding kept beside the form for the lines, px. A line bows out at most this far past the edge." },
      ],
    },
  ],
  handles: [
    "Lines are measured from the elements themselves after every layout change: a ResizeObserver on the form, the submit control and every target, plus a watch for targets that mount later, so an error message pushing fields down moves the lines with them.",
    "A line that leaves the list retracts toward the button and fades; one that comes back during its retract draws in again from where it is.",
    "Lines that start together draw one after another in field order, 40ms apart; the dot at the end appears as the line arrives.",
    "Coordinates are taken in the form's own layout pixels, so the lines stay attached under CSS zoom or a scaled preview.",
    "The drawing is aria-hidden and takes no pointer events: it never covers a control and adds nothing to read. Errors still live in the fields.",
    "Right-to-left pages swap start and end. Reduced motion shows and removes lines at once.",
  ],
  states: [
    { state: "Line in", moves: "The stroke draws from the submit control to the field; the end dot pops in as it arrives", timing: "420ms ease out, 40ms between lines" },
    { state: "Line out", moves: "The stroke pulls back toward the button and fades; the dot fades first", timing: "280ms ease out" },
    { state: "Layout change", moves: "The path is redrawn at its new place, no animation", timing: "next frame" },
    { state: "Reduced motion", moves: "Lines appear and disappear without drawing", timing: "0ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "Gives each control its label, aria-invalid and the error text the line points to." },
    { slug: "unsaved-changes", title: "Unsaved Changes", note: "Guard the same form against leaving with edits." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The lines are a visual shortcut only. Move focus to the first invalid field on a failed submit (the example does), keep an error message under each field, and announce the count in a polite status line if the form is long.",
        "Put `data-trace-target` on an element that wraps the visible control, not on the hidden input of a custom widget, so the line ends at something a sighted user can see.",
      ],
    },
  ],
  whenToUse: ["A form that validates on submit, where the reader is at the button and the problems are above it."],
  whenNotToUse: [
    "Inline validation while typing: the field's own message is enough, and lines would flicker in and out with every key. Use [Form Field](/docs/form-field) `useInlineValidation`.",
    "Forms wider than a card or split into columns: the lines would cross the fields. Point to the first error with focus and a summary instead.",
  ],
};

export default meta;
