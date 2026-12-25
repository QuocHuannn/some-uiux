import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "progress-submit",
  title: "Progress Submit",
  description:
    "A submit button that fills up as its form does: two of four done is half a fill, and the label turns over where the edge passes. Pressed early it goes to the next thing to fill in. Pressed when full it sends, and shows working, sent or failed in place.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Forms of three to eight fields on one page", "Requests, reports and sign-ups on a phone", "Any form where people press too early"],
  examples: [
    { title: "Progress Submit", controls: [], registry: ["progress-submit"] },
    { title: "Hiring the hall", controls: ["Connection"], registry: ["progress-submit"] },
  ],
  registry: ["progress-submit"],
  props: [
    {
      title: "ProgressSubmit",
      rows: [
        { name: "steps", type: "SubmitStep[]", default: "required", description: "{ done, reason, target? } for each thing the form needs, in order. reason is what to say while it is missing; target is the control to go to." },
        { name: "children", type: "ReactNode", default: "required", description: "The label." },
        { name: "onAction", type: "() => unknown", description: "Sends the form. Return the promise: false or a rejection shows failedLabel. Without it the form submits natively." },
        { name: "state / onStateChange", type: "\"idle\" | \"working\" | \"done\" | \"failed\"", description: "The state, when the sending happens elsewhere." },
        { name: "workingLabel / doneLabel / failedLabel", type: "ReactNode", default: "\"Sending…\" / \"Sent\" / \"That didn’t send. Try again\"", description: "All labels share one cell, so the button is as wide as the longest." },
        { name: "size / …button props", type: "ButtonSize / ButtonHTMLAttributes", default: "\"lg\" / -", description: "It fills its container; className changes that." },
      ],
    },
  ],
  handles: [
    "Pressing early moves focus to the first thing missing and says what it is.",
    "The browser’s own checks, such as an e-mail without an @, still run before anything is sent.",
    "The button is never disabled, so focus stays on it from the first press to the result.",
    "After a result, the next change in the form brings the label back: an old “Sent” does not stand over new text.",
    "The fill stays full while sending, also when the form is cleared.",
    "A second press while it is sending does nothing.",
  ],
  states: [
    { state: "Filling", moves: "The edge moves to the new share; the count at the end follows", timing: "420ms" },
    { state: "Full", moves: "An arrow takes the place of the count", timing: "180ms" },
    { state: "Working, done, failed", moves: "The label swaps; a spinner, then a check that draws", timing: "until answered" },
    { state: "Reduced motion", moves: "The fill jumps to its new place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "Labels, hints and errors for the fields." },
    { slug: "blocked-button", title: "Blocked Button", note: "The same guidance without the fill." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The description says how many are filled in and what comes next. Working, sent and failed are announced. The fill is decoration: the count says the same in digits."] },
  ],
  whenToUse: ["Every field counts the same and all of them are needed."],
  whenNotToUse: ["Long forms: split them with [Stepper](/docs/stepper).", "Forms with mostly optional fields: a [Button](/docs/button) is honest from the start."],
};

export default meta;
