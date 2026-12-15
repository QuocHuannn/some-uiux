import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "confirm-morph",
  title: "Confirm Morph",
  description: "A destructive button that asks in place: it morphs into a one-line question with Cancel and Confirm, then a spinner, then the result with Undo, or the error with Retry. An optional countdown leaves a few seconds to change your mind. Nothing beside it moves.",
  section: "Components",
  category: "Actions",
  usedFor: ["Delete a project or a file right where the button is", "Remove a member or revoke a key", "Discard a draft with Undo", "Row actions in a table without a dialog"],
  examples: [
    { title: "Confirm Morph", controls: ["Confirm with", "Press Countdown", "Next request", "Succeeds Fails"], registry: ["confirm-morph"] },
    { title: "In a list", controls: [], registry: ["confirm-morph", "avatar"] },
  ],
  registry: ["confirm-morph"],
  props: [
    {
      rows: [
        { name: "label / icon", type: "ReactNode", description: "The resting button, e.g. Delete project with a trash glyph. label is required." },
        { name: "prompt", type: "ReactNode", description: "The question; defaults to the label and a question mark. Truncated when the row is too narrow." },
        { name: "confirmLabel / cancelLabel", type: "string", default: '"Delete" / "Cancel"', description: "The answers." },
        { name: "pendingLabel / doneLabel / errorLabel", type: "string", default: '"Deleting" / "Deleted" / "Couldn’t delete"', description: "Beside the spinner, the check and the alert." },
        { name: "retryLabel / undoLabel / undoingLabel", type: "string", default: '"Retry" / "Undo" / "Restoring"', description: "The result buttons and the undo spinner." },
        { name: "onConfirm", type: "() => void | Promise", description: "Runs on confirm. A promise shows the spinner; a rejection shows the error with Retry." },
        { name: "onUndo", type: "() => void | Promise", description: "Offering it adds Undo to the result." },
        { name: "onCancel", type: "() => void", description: "Cancel, Escape, an outside press or the timeout answered no." },
        { name: "tone", type: '"danger" | "neutral"', default: '"danger"', description: "Confirm in red for something destroyed, in the accent for something important but reversible." },
        { name: "confirmMode / countdown / countdownLabel", type: '"press" | "countdown" / number / string', default: '"press" / 3', description: "Countdown runs the action after the seconds; Cancel or Escape can still stop it." },
        { name: "state / defaultState / onStateChange", type: '"idle" | "confirming" | "pending" | "done" | "error"', description: "Control it, or start it elsewhere." },
        { name: "confirmTimeout / resultTimeout", type: "number", default: "6000 / 5000", description: "ms before the question or the result goes back to rest; 0 never. Held while the pointer rests on it or the tab is hidden." },
        { name: "cancelOnOutsidePress", type: "boolean", default: "true", description: "A press elsewhere cancels the question." },
        { name: "size / disabled / className", type: '"sm" | "md" / boolean / string', default: '"md"', description: "28 or 32px high, the same as Button." },
      ],
    },
  ],
  handles: [
    "The surface springs to each face's width while the faces crossfade at their own width: text never squeezes, neighbours never jump",
    "Focus follows the morph when it was inside: Confirm while asking, the control while working, Undo or Retry on a result, the button at rest; a timeout never steals focus",
    "A double click cannot confirm: a press within 280ms of the question opening is ignored",
    "Enter in the question confirms; Escape cancels the question or dismisses a result",
    "A slow failure after Undo or Cancel is ignored: only the latest request updates the control",
    "Every step is announced in a polite live region",
  ],
  states: [
    { state: "Face change", moves: "Width springs; the old face fades out, the new one fades in", timing: "glide spring; 120ms out, 180ms in" },
    { state: "Countdown", moves: "A ring drains and the seconds settle in", timing: "linear over the countdown" },
    { state: "Done", moves: "A green disc pops and its tick draws", timing: "180ms" },
    { state: "Error", moves: "The alert shakes", timing: "280ms" },
    { state: "Reduced motion", moves: "Faces and width change at once; the ring stays full while the seconds count", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hold-button", title: "Hold Button", note: "When an accidental tap must be nearly impossible: press and hold to confirm." },
    { slug: "action-button", title: "Action Button", note: "For safe actions that need no question." },
    { slug: "dialog", title: "Dialog", note: "When the consequence takes more than one line, or a name must be typed to confirm." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The question is a group named by its prompt. Focus moves to Confirm when it opens and back to the button when it closes, so a keyboard user never loses their place. While the action runs the control holds focus with aria-busy. Every step (the question, Cancelled, Deleting, Deleted with Undo available, the error) is announced politely.",
      ],
    },
    {
      title: "Why there is no hold mode",
      paragraphs: ["Holding to confirm is what Hold Button does. Confirm Morph asks a question and offers Undo; use Hold Button when the gesture itself must be the guard."],
    },
  ],
  whenToUse: ["Destructive or important actions where a dialog would be heavier than the decision."],
  whenNotToUse: [
    "The consequence needs explaining or typing a name: use a [Dialog](/docs/dialog).",
    "A safe action with progress: use [Action Button](/docs/action-button).",
    "Press and hold as the safeguard: use [Hold Button](/docs/hold-button).",
  ],
};

export default meta;
