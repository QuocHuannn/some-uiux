import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-autofill-field",
  title: "AI Autofill Field",
  description: "A text field for a value an AI filled in. Until a person deals with it, the value reads as a draft: a dashed outline, a soft tint and a line above that says where it came from and how sure the model is. The check (or Ctrl/Cmd + Enter) confirms it, the cross (or Esc) brings back what was there before, and typing takes the field over at once. AiAutofillGroup fills several fields in one go, staggered, with Accept all and a retry on any field that failed.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Fields read from a receipt, label or email",
    "Prefilled values from past records",
    "Review before an AI value is saved",
    "Batch fill with Accept all"
  ],
  examples: [
    {
      title: "AI Autofill Field",
      controls: ["A read fails"],
      registry: ["ai-autofill-field"],
    },
    {
      title: "Single fields",
      controls: [],
      registry: ["ai-autofill-field"],
    }
  ],
  registry: ["ai-autofill-field"],
  props: [
    {
      title: "AiAutofillField",
      rows: [
        { name: "label", type: "string", description: "The field's label, also used in the accept, dismiss and retry button names." },
        { name: "value / defaultValue", type: "string", description: "Controlled or uncontrolled text." },
        { name: "suggestedValue", type: "string", description: "What the AI proposes. Given alone (uncontrolled), the field starts suggested." },
        { name: "status / defaultStatus", type: "\"empty\" | \"filling\" | \"suggested\" | \"accepted\" | \"edited\" | \"dismissed\" | \"error\"", default: "\"empty\"", description: "The lifecycle. filling shows a sweep and keeps the field focusable but read-only." },
        { name: "source", type: "string", description: "Where the value came from, shown as “Suggested · source”." },
        { name: "confidence", type: "number", description: "0..1 or 0..100, shown as a percent while suggested." },
        { name: "error / onRetry", type: "string / () => void", description: "The message under the field in the error state, and a Retry button inside it." },
        { name: "onValueChange", type: "(value, status) => void", description: "Every change with the status it leads to." },
        { name: "onAccept / onDismiss", type: "(value) => void / () => void", description: "The check or Ctrl/Cmd + Enter / the cross or Esc." },
        { name: "staggerMs", type: "number", default: "0", description: "Delay of the source line's entrance in a batch (0 to 240)." },
        { name: "placeholder, disabled, id, name, className", type: "-", description: "Passed through; className is on the wrapper." }
      ]
    },
    {
      title: "AiAutofillGroup",
      rows: [
        { name: "title / subtitle", type: "string", description: "The card heading (also its accessible name) and a quieter line, e.g. the file being read." },
        { name: "defaultFields / fields / onFieldsChange", type: "AutofillFieldInput[] / AutofillFieldState[]", description: "Uncontrolled fields, or controlled state (build it with createAutofillField)." },
        { name: "extract", type: "(field) => Promise<string>", description: "Reads one field; reject with an Error to show its message. Called for every field on Run and for one on Retry. Without it, Run lands each suggestedValue." },
        { name: "runLabel", type: "string", default: "\"Fill with AI\"", description: "The run button's text." },
        { name: "onAcceptAll", type: "(fields) => void", description: "After Accept all." },
        { name: "columns", type: "boolean", default: "true", description: "Two columns from sm; with four fields the first and last span both." },
        { name: "footer", type: "ReactNode", description: "Replaces the hint on the right of the footer." }
      ]
    }
  ],
  handles: [
    "Keeps an AI value visibly provisional (dashed sky outline, a light tint, slightly softer text) until it is accepted, dismissed or typed over.",
    "Shows where the value came from and the model's confidence in a line above the field, and swaps it for Confirmed with a drawn check, Edited, or Could not fill.",
    "Confirms with the check button or Ctrl/Cmd + Enter, dismisses with the cross or Esc (restoring what the field held before), and hands the field to the person on the first keystroke.",
    "Shows a read in progress as a soft sweep across a read-only field that stays focusable, and a failed read as a red outline with the message and Retry.",
    "Fills a whole card with AiAutofillGroup: Run calls your extract for every field, results land one after another in a 45ms stagger, Accept all confirms the pending ones, and a hairline under the header fills as fields are confirmed.",
    "Voids results from an earlier run when Run is pressed again or the card unmounts, and clears every timer it set."
  ],
  states: [
    { state: "First render", moves: "Nothing. Fields paint in their status", timing: "none" },
    { state: "Reading", moves: "A faint band sweeps across the field", timing: "1.2s loop" },
    { state: "Suggestion lands", moves: "The outline turns dashed and tinted; the source line rises in, staggered across a batch", timing: "180ms, 45ms apart, at most 240ms spread" },
    { state: "Accept", moves: "The outline turns solid and a check draws beside Confirmed", timing: "180ms" },
    { state: "Progress", moves: "The hairline under the header grows and turns green when all are confirmed", timing: "280ms" },
    { state: "Reduced motion", moves: "No sweep, no rise, no draw; a batch lands at once", timing: "0ms" }
  ],
  worksWith: [
    { slug: "smart-form-fill", title: "Smart Form Fill", note: "Covers a related job: that block reads pasted text beside the form and highlights the source words; this is the field you put in your own form." },
    { slug: "form-field", title: "Form Field", note: "Pairs with it: plain fields beside the AI-filled ones." },
    { slug: "document-extract", title: "Document Extract", note: "Pairs with it: extract from a long document, then review the values here." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The source line and the error message are tied to the input with aria-describedby, so the field reads as “Merchant, Suggested · Receipt header 97%”.",
        "- Accept, dismiss and retry are named for their field (“Accept the suggestion for Total”) and leave focus in the input when they go away; Accept all hands focus to the run button.",
        "- While reading, the input is read-only with aria-busy rather than disabled, so focus is never dropped.",
        "- Accepts, dismissals and the batch result are announced in polite live regions."
      ]
    }
  ],
  whenToUse: [
    "Any form where an AI proposes values a person must still own: show them as drafts and let people confirm, fix or clear each one."
  ],
  whenNotToUse: [
    "The values come from text the person pastes next to the form and should be traced back to it: use [Smart Form Fill](/docs/smart-form-fill).",
    "Inline completion while someone types: use [Ghost Text](/docs/ghost-text)."
  ]
};

export default meta;
