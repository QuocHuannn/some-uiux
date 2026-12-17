import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "smart-form-fill",
  title: "Smart Form Fill",
  description: "A form that fills itself from text someone already has. Paste a customer's message or your own call notes next to the form, the AI reads it, and the fields fill one after another. Each value shows how sure the model is, and the words it was taken from light up in the text. Values below your threshold wait for Looks right or an edit before Save will go through, and Undo fill brings back whatever was in the form before.",
  section: "Blocks",
  category: "Review",
  usedFor: ["Delivery, booking or return requests taken from emails", "CRM records from signatures and call notes", "Support intake from a forwarded message", "Any form whose answers already sit in a block of text"],
  examples: [
    { title: "Smart Form Fill", controls: ["Reading", "Fail every read", "Saving", "Fail the save"], registry: ["smart-form-fill", "switch"] },
    { title: "A short form, no examples", controls: [], registry: ["smart-form-fill"] },
  ],
  registry: ["smart-form-fill"],
  props: [
    {
      rows: [
        { name: "fields", type: "{ id, label, kind?, placeholder?, span?, autoComplete?, required? }[]", description: "The form in order. kind is text, email, tel or multiline (a two-row textarea that takes the full row); span full stretches a field across both columns. required and email fields are checked on Save." },
        { name: "extract", type: "(text, { signal, fields }) => Promise<Record<fieldId, { value, confidence, source?, note? }>>", description: "Reads the text. confidence runs 0 to 1, source is the exact words used (they light up), and note says why a value is uncertain. Stop, Escape, a new read or unmounting aborts the signal. Throw an Error with a short reason to show it." },
        { name: "defaultValues / onValuesChange", type: "Record<string, string> / (values) => void", description: "Starting values, and every change, typed or filled." },
        { name: "reviewBelow", type: "number", default: "0.8", description: "Values under this confidence ask for a check: amber ring, the note and Looks right under the field. Save is refused until each one is confirmed or edited." },
        { name: "samples", type: "{ label, text }[]", description: "Texts behind Use an example, taken in turn. Leave it out to hide the button." },
        { name: "autoPlay", type: "boolean", default: "false", description: "Reads the first sample once the card has been half on screen for a second. Silent; any press, key or focus inside stops a read in flight or lands the fill at once." },
        { name: "onFill / onUndo", type: "(result) => void / (restored) => void", description: "After the last value of a read has landed, and after Undo fill." },
        { name: "onSubmit", type: "(values) => void | Promise<void>", description: "Saves. The button shows a spinner while the promise runs; a rejection's message shows in the footer and the form stays." },
        { name: "model", type: "{ name: string; mark?: ReactNode }", default: '{ name: "Lumen Swift 2" }', description: "Named while the text is read." },
        { name: "title / description / submitLabel", type: "ReactNode / ReactNode / string", default: '"Fill from text" / – / "Save"', description: "Card heading, the line under it and the submit button." },
        { name: "simulated", type: "boolean", default: "false", description: "Adds Simulated, nothing was sent to the announcements." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Pasting reads straight away; Cmd or Ctrl with Enter reads typed text; Stop and Escape cancel the read through its AbortSignal and leave the form as it was",
    "Values land in form order 110ms apart, each with a 900ms tint over its field that only fades; with reduced motion they land together",
    "After a read the text turns into a scrollable read view where every value's source is a highlight; hovering or focusing a field strengthens its highlight, and hovering a highlight does the same for the field",
    "Undo fill keeps the values from just before the last read, including anything typed, and puts them all back in one step",
    "Editing a filled value marks it Edited; Looks right marks it Confirmed and returns focus to the field, since the button leaves with the note",
    "Save checks required fields, email format and open checks together, says what is missing and moves focus to the first field that needs you",
    "Fill fields, Stop and Change text share one button with the width of its longest label, so focus and the pointer stay put",
  ],
  states: [
    { state: "Empty", moves: "Textarea with a hint for the shortcut; status asks for text", timing: "-" },
    { state: "Reading", moves: "Textarea locks, the hint shimmers, the button reads Stop", timing: "until extract settles" },
    { state: "Filling", moves: "Values land one by one with a tint; status counts them", timing: "110ms apart, 900ms tint" },
    { state: "Filled", moves: "Confidence beside each label, highlights in the text, notes and Looks right under uncertain fields", timing: "160ms swaps" },
    { state: "Not saved", moves: "Red errors under the fields, amber checks still open, focus on the first", timing: "instant" },
    { state: "Read failed", moves: "Reason in the footer, text kept for another try", timing: "instant" },
    { state: "Reduced motion", moves: "No tint fade or shimmer; values land together", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-form", title: "Voice Form", note: "The same idea with speech: fields filled from what someone says." },
    { slug: "document-extract", title: "Document Extract", note: "Typed fields from a whole document with a page viewer, rather than a short paste." },
    { slug: "form-field", title: "Form Field", note: "For the rest of the form around it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every field has a visible label tied to it, required fields carry aria-required, and errors, notes and the confidence word are joined to the field through aria-describedby. A field waiting for a check is aria-invalid until it is confirmed or edited; its Looks right button names the field.",
        "A polite status region speaks when a read starts, how many fields were filled and which need a check, when one is confirmed, Undo, and the result of Save, never per value; the autoplayed read is silent. Keyboard users can tab into the read view, a labelled region, and scroll it. Confidence is always a word and a number beside a dot, never the dot alone.",
      ],
    },
    {
      title: "Wiring a real model",
      paragraphs: [
        "Ask for structured output with value, confidence and the exact source substring for each field id, and a short note when confidence is low. Keep reviewBelow near 0.8 so guesses (one of two phone numbers, a day without a date) are confirmed by a person rather than saved quietly. Do not log the pasted text if it can hold personal data.",
      ],
    },
  ],
  whenToUse: ["A form whose answers usually arrive as free text (an email, a signature, call notes) and where a person should see and confirm what the AI filled in."],
  whenNotToUse: [
    "Plain data entry with nothing to paste: use [Form Field](/docs/form-field) and inputs.",
    "Long documents or scans: use [Document Extract](/docs/document-extract).",
    "Importing many records at once: use a table import.",
  ],
};

export default meta;
