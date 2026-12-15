import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "confirm-popover",
  title: "Confirm Popover",
  description:
    "Ask before something irreversible without leaving the spot: the pressed button swells into a small card that spells out what will be lost, can ask for the resource's name to be typed, and turns its Confirm button into a progress meter. When the work succeeds the card shrinks back into the button with a check; when it fails it stays put with the reason and a retry.",
  section: "Components",
  category: "Overlays",
  usedFor: [
    "Settings pages with a danger zone: wiping a workspace, removing someone, handing over ownership",
    "Row actions in a table, where a dialog would hide the row being changed",
    "Revoking keys or cancelling a plan with the consequence spelled out",
    "Long actions that report progress and can fail",
  ],
  examples: [
    { title: "Confirm Popover", controls: ["Next request", "Succeeds Fails", "Delete asks to", "Type the name Off", "Progress", "Reported Unknown"], registry: ["confirm-popover"] },
    { title: "Row actions", controls: ["Tone", "Danger Neutral", "Size", "Small Medium"], registry: ["confirm-popover"] },
    { title: "Failure and retry", controls: [], registry: ["confirm-popover"] },
  ],
  registry: ["confirm-popover"],
  props: [
    {
      rows: [
        { name: "children / icon", type: "ReactNode", description: "What the resting button says (required) and an optional 16px glyph in front of it." },
        { name: "title", type: "ReactNode", description: "The question at the top of the card; screen readers use it as the card's name. Required." },
        { name: "description", type: "ReactNode", description: "What happens if the user goes ahead. Read out as the card's description, so lead with the cost." },
        { name: "confirmText", type: "string", description: "Makes the user type this word (usually the resource name) before Confirm works. Letter case and surrounding spaces do not matter. The meter fills letter by letter while the input agrees with it; a premature Enter jiggles the card." },
        { name: "confirmLabel / cancelLabel", type: "string", default: '"Delete" / "Cancel"', description: "Text of the two buttons." },
        { name: "pendingLabel / doneLabel", type: "string", default: '"Deleting" / "Deleted"', description: "Inside the meter while working (plus a percentage if you report one), and next to the check on the button afterwards. A short doneLabel keeps the button from changing size." },
        { name: "errorTitle / retryLabel", type: "ReactNode / string", default: '"That didn’t work" / "Try again"', description: "Bold first line of the failure notice (the thrown Error's message follows it) and what Confirm says after a failure." },
        { name: "tone", type: '"danger" | "neutral"', default: '"danger"', description: "danger paints the trigger and the meter with the destructive token. neutral paints them in the foreground colour, for heavy steps that can still be reversed." },
        { name: "onConfirm", type: "({ setProgress, signal }) => void | Promise", description: "Does the work. Call setProgress with 0–1 to drive the meter (otherwise a band loops). signal aborts when the component goes away. Throwing or rejecting shows the failure." },
        { name: "onCancel / onDone / onError", type: "() => void / () => void / (error) => void", description: "The user backed out (Cancel, Escape, click elsewhere); the check finished showing on the button; the action threw." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", description: "Drive the card from outside, or have it start open." },
        { name: "onPhaseChange", type: '(phase: "idle" | "confirming" | "working" | "done" | "error") => void', description: "Every step, for analytics or a parent that mirrors it." },
        { name: "align / side", type: '"start" | "end" / "auto" | "top" | "bottom"', default: '"start" / "auto"', description: "align picks which side of the trigger the card lines up with; use end when the trigger sits on the right of a row. side forces the card below or above; auto opens upward only if the space underneath is too short." },
        { name: "width", type: "number", default: "320", description: "Card width in px. Under 520px of screen the card ignores it and spans the screen with 16px free on either side." },
        { name: "resultDuration", type: "number", default: "1600", description: "How long (ms) the button shows the check before going back to its label." },
        { name: "size / disabled / className", type: '"sm" | "md" / boolean / string', default: '"md"', description: "28 or 32px high like Button; disabled trigger; class on the root." },
      ],
    },
  ],
  handles: [
    "One surface: a layer drawn exactly over the button springs its four edges out to the card, so the card is the button grown, not a panel appearing beside it",
    "Measures the room around the trigger: opens downward when it fits, upward when it does not, and slides sideways to keep a 16px gap to the screen edge, even on a 320px phone",
    "On open, keyboard focus goes to the name field if there is one, otherwise to Cancel; Tab loops among the card's controls; the trigger gets focus again when the card has shrunk away",
    "A press within 320ms of opening is ignored, so a double click on the button never confirms",
    "Confirm stays reachable while locked (aria-disabled) and tells you why by shaking and focusing the field",
    "Cancel folds away while the action runs and Confirm becomes the progress bar, its label inverting exactly at the fill edge",
    "Escape and outside presses are ignored while the action runs; a failure keeps the card open with the reason and Try again",
    "The trigger keeps its width while it shows the check",
    "Every step is announced in a polite live region; progress is spoken in quarters, not every tick",
  ],
  states: [
    { state: "Open", moves: "The layer springs from the button's box to the card's; the button face fades out, the content rises 6px out of a 4px blur", timing: "morph spring (slight bounce); 100ms out, 200ms in after 60ms" },
    { state: "Typing the name", moves: "The meter grows with each correct letter", timing: "snappy spring" },
    { state: "Working", moves: "Cancel folds away, the bar takes the row and fills with progress, or a band sweeps", timing: "glide; 1.4s sweep loop" },
    { state: "Done", moves: "The bar fills, then the card folds back into the button and the check draws", timing: "260ms hold, glide spring" },
    { state: "Error", moves: "The card shakes once and the reason unfolds above the buttons", timing: "320ms; glide fold" },
    { state: "Close", moves: "Content fades, the card folds into the button, the button face returns", timing: "100ms; glide spring" },
    { state: "Reduced motion", moves: "The card appears and goes at once; no sweep, no shake", timing: "0ms" },
  ],
  worksWith: [
    { slug: "confirm-morph", title: "Confirm Morph", note: "A one-line question inside the button's own row, when no consequence needs explaining." },
    { slug: "hold-button", title: "Hold Button", note: "When the gesture itself should be the guard." },
    { slug: "dialog", title: "Dialog", note: "For a long form or several decisions." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Enter or Space on the trigger opens the card. Focus lands in the name field when one is required, else on Cancel, and Tab or Shift+Tab move around the field and both buttons without leaving the card. Pressing Enter in the field goes ahead only when the name is right; with a typo the card wobbles and the caret stays put. Escape backs out of the question, or out of a failure notice, and the trigger is focused again after the card has collapsed.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The trigger announces that it opens a dialog and whether it is expanded. The card itself is an alertdialog that does not trap the page: its heading gives it a name and the consequence text gives it a description. When a name must be typed, the label above the field shows that name, and the field reports itself invalid as soon as the input stops matching. During the action the card reports aria-busy and focus stays on the meter. A polite status message says what is happening, repeats the percentage every quarter and then the outcome. A failure appears as a role=\"alert\" message tied to the retry button, which receives focus.",
      ],
    },
    {
      title: "Writing the copy",
      paragraphs: [
        "State the damage plainly and with numbers, e.g. “This erases 312 saved runs and both API keys.” Ask for a typed name only for the most destructive steps, because the extra work is the point. If onConfirm throws an Error with a readable sentence, that sentence is shown beneath the error title.",
      ],
    },
  ],
  whenToUse: [
    "Something that cannot be taken back, or that matters a lot, where people should read the cost first: erasing data, revoking a key, removing a member, ending a plan.",
    "Row actions where a dialog would hide the row being changed.",
  ],
  whenNotToUse: [
    "A reversible removal such as archiving: act at once and offer undo with a [Toast](/docs/toast).",
    "A one-word confirmation in a toolbar: use [Confirm Morph](/docs/confirm-morph).",
    "A long form or several decisions: use a [Dialog](/docs/dialog).",
  ],
};

export default meta;
