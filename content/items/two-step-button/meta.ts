import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "two-step-button",
  title: "Two-Step Button",
  description:
    "An inline “are you sure?” with no dialog and no layout shift. The first press arms the button: it turns solid red, its label becomes the question and a bar along the bottom drains. A second press inside that window confirms. It disarms on timeout, Escape, leaving the button or hiding the tab, ignores a second press that lands too soon, and keeps one width through every state so the second press lands where the first did.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Revoke, remove and delete buttons in table rows and lists",
    "Toolbar actions where a dialog or a growing card would cover the work",
    "Card footers with one risky action",
  ],
  examples: [
    { title: "Two-Step Button", controls: ["Outcome", "Succeeds Fails", "Armed for", "2s 3s 5s"], registry: ["two-step-button"] },
    { title: "Looks and sizes", controls: [], registry: ["two-step-button"] },
  ],
  registry: ["two-step-button"],
  props: [
    {
      rows: [
        { name: "children / icon", type: "ReactNode", default: "required / -", description: "The resting label and an optional icon before it." },
        { name: "onConfirm", type: "() => unknown", default: "required", description: "Runs on the confirming press. A promise shows a spinner; throwing shows failedLabel." },
        { name: "timeout", type: "number", default: "3000", description: "How long it stays armed, ms." },
        { name: "guard", type: "number", default: "350", description: "A second press sooner than this after arming is ignored (double click, double tap, held Enter)." },
        { name: "variant / size", type: "\"destructive\" | \"secondary\" | \"ghost\" / \"sm\" | \"md\" | \"lg\"", default: "\"destructive\" / \"md\"", description: "The resting look from Button. Armed is always solid red." },
        { name: "armedLabel / pendingLabel / doneLabel / failedLabel", type: "ReactNode", default: "\"Press again to confirm\" / \"Working…\" / \"Done\" / \"Didn’t work\"", description: "The label in each state. All share one cell, so the button is as wide as the longest." },
        { name: "armedHint / disarmedText", type: "string", description: "Read out when it arms, and when it goes back without confirming." },
        { name: "resetAfter", type: "number", default: "1800", description: "ms before done or failed return to rest; 0 keeps them (done stays aria-disabled; a press on failed arms again)." },
        { name: "onPhaseChange", type: "(phase) => void", description: "idle, armed, pending, done, failed." },
        { name: "…button props", type: "ButtonHTMLAttributes", description: "aria-describedby, disabled, className and the rest go to the button." },
      ],
    },
  ],
  handles: [
    "It is one button from first press to result, so focus never moves and nothing beside it shifts.",
    "The armed window and its bar come from one deadline; hiding the tab disarms, because you cannot see what you are confirming.",
    "Escape and moving focus away disarm; a held Enter only counts its first press.",
    "Busy and done are aria-disabled rather than disabled, so a keyboard user keeps their place.",
    "Arming, timing out, done and failed are each announced once in a polite live region.",
  ],
  states: [
    { state: "Armed", moves: "Background turns solid red; a white bar drains along the bottom edge", timing: "120ms colour; linear over the timeout" },
    { state: "Working", moves: "A spinner replaces the label", timing: "until onConfirm settles" },
    { state: "Done", moves: "A check draws beside the label", timing: "180ms" },
    { state: "Reduced motion", moves: "The bar stays still at full width; same timing", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hold-button", title: "Hold Button", note: "When the action deserves a deliberate press and hold instead of two taps." },
    { slug: "confirm-morph", title: "Confirm Morph", note: "When there is room to ask a full question with Cancel and Confirm." },
  ],
  notes: [],
  whenToUse: [
    "A risky action in a tight spot, where two deliberate presses are enough and a dialog would be too much.",
  ],
  whenNotToUse: [
    "When the person needs to read what will be lost: use [Confirm Popover](/docs/confirm-popover).",
    "Actions that must never fire by accident, even on two presses: use [Hold Button](/docs/hold-button) or [Arming Switch](/docs/arming-switch).",
  ],
};

export default meta;
