import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sentence-confirm",
  title: "Sentence Confirm",
  description:
    "A confirmation that asks in one large sentence. Hold the button and the sentence is erased letter by letter; let go and it is written back. A short press does the erasing for you, and a second press stops it. Pointing at the other button rewrites the verb to what that button does. As a dialog or in place, with saving and failure.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: ["Deleting one thing from a list", "Sending, publishing or closing something that cannot be called back", "A question people should really read"],
  examples: [
    { title: "Sentence Confirm", controls: [], registry: ["sentence-confirm"] },
    { title: "Over a list", controls: [], registry: ["sentence-confirm"] },
    { title: "Not a loss, but final", controls: [], registry: ["sentence-confirm"] },
  ],
  registry: ["sentence-confirm"],
  props: [
    {
      title: "SentenceConfirm and SentenceConfirmPanel",
      rows: [
        { name: "verb / object", type: "string", default: "required", description: "\"Delete\" and \"lantern-api\": together they are the question. Another verb or object starts over. In the dialog that waits until the work has ended, so the page may clear the name as soon as the thing is gone." },
        { name: "done", type: "string", default: "required", description: "What the verb turns into at the end: \"Deleted\"." },
        { name: "keep", type: "string", default: "\"Keep\"", description: "The harmless verb, on its button and in the sentence while that button is pointed at." },
        { name: "description", type: "ReactNode", description: "What goes with it, and what does not." },
        { name: "onConfirm", type: "() => void | Promise", description: "Runs once the sentence is gone. Return the promise of the work: the sentence waits. If it rejects, its message is shown and the sentence writes itself back." },
        { name: "holdMs", type: "number", default: "1200", description: "How long to hold. A single press takes twice as long, so there is time to stop it. 0: one press does it at once." },
        { name: "tone", type: "\"danger\" | \"primary\"", default: "\"danger\"", description: "primary for something final that is not a loss." },
        { name: "labels", type: "Partial<SentenceConfirmLabels>", description: "Every other word: question, hint, stop, running, stopped, working, close, failed. question(verb, object) also sets the order of the big sentence, for example with the verb at the end; use both in it." },
      ],
    },
    {
      title: "SentenceConfirm",
      rows: [
        { name: "open / onOpenChange", type: "boolean / (open) => void", default: "required", description: "The dialog. Keep, Escape, the close button and a click beside it all close it and change nothing." },
        { name: "closeAfter", type: "number | null", default: "1400", description: "Closes by itself this long after it is done. null: only its button does." },
      ],
    },
    {
      title: "SentenceConfirmPanel",
      rows: [
        { name: "onKeep", type: "() => void", description: "Shows the harmless button." },
        { name: "headingLevel", type: "2 | 3 | 4", default: "2", description: "The question is the heading of the card." },
      ],
    },
  ],
  handles: [
    "Holding is one way in, not the only one: a short press with a finger, a mouse, Enter, Space, a switch or a screen reader starts the erasing by itself, and one more press stops it.",
    "Let go early, slide off the button, leave the window or the tab, or press Escape: nothing happens, and the sentence is written back.",
    "onConfirm runs once per question. A press while the sentence is still coming back takes at least half the usual time, so a stray one can be stopped.",
    "Erased letters keep their place, so the dialog never changes its size and a long name can wrap over several lines.",
    "Closing the dialog while the work is on its way does not stop the work; its result belongs to the page then.",
    "On its way out the dialog keeps saying the last question, even when the page has already cleared the name.",
  ],
  states: [
    { state: "Pointing at a button", moves: "The cursor goes to the verb and rewrites it to what that button does", timing: "24ms a letter" },
    { state: "Holding", moves: "The sentence is erased from its end; the letters before the cursor shiver", timing: "holdMs" },
    { state: "One press", moves: "The same without a hand on it; the button says Stop", timing: "2 × holdMs" },
    { state: "Let go or stopped", moves: "The sentence writes itself back", timing: "up to 420ms" },
    { state: "Working and done", moves: "The verb is rewritten to the labels working and done", timing: "24ms a letter" },
    { state: "Refused", moves: "The sentence comes back and the reason is written under it", timing: "up to 420ms" },
    { state: "Reduced motion", moves: "Letters come and go without moving, and the cursor does not blink. Holding takes as long as before", timing: "holdMs" },
  ],
  worksWith: [
    { slug: "undo-toast", title: "Undo Toast", note: "When it can be brought back: do it at once and offer an undo." },
    { slug: "dialog", title: "Dialog", note: "What it opens in." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The dialog is named by the whole question in plain words; the big sentence that is written and erased is hidden from screen readers. The focus starts on the harmless button. That a press started, how to stop it, the work and its end are said in a live region, and an error as an alert.",
        "The confirm button stays the same element through all of it, so the focus never falls off the page: it is Delete, then Stop, then Close.",
      ],
    },
  ],
  whenToUse: ["One thing goes for good, and the question should be read and not clicked away."],
  whenNotToUse: ["It can be undone: use [Undo Toast](/docs/undo-toast).", "A small action inside a card: use [Hold Button](/docs/hold-button).", "A whole project or workspace: let people [type its name](/docs/type-to-delete)."],
};

export default meta;
