import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "paper-toss",
  title: "Paper Toss",
  description:
    "Delete a file by throwing it away. Drag the document and it crumples into a paper ball as it leaves its spot; flick it upwards and it flies under gravity, bouncing off the walls, until it drops into the bin or falls short and comes back. Holding it right over the bin and letting go drops it straight in. A hit swaps the stage for a deleted row with Undo. A plain press, Enter or Space throws a clean shot, so nobody has to aim.",
  section: "Components",
  category: "Engagement",
  usedFor: [
    "Deleting a draft, a photo or a note in a playful consumer app",
    "Clearing a finished item in a personal to-do or scrapbook tool",
    "A delightful empty-the-trash moment that still offers Undo",
  ],
  examples: [{ title: "Paper Toss", controls: [], registry: ["paper-toss"] }],
  registry: ["paper-toss"],
  props: [
    {
      rows: [
        { name: "fileName", type: "string", description: "The file being thrown away, printed under the sheet, in the instructions and in the deleted row." },
        { name: "title", type: "string", default: '"Delete this file?"', description: "Heading above the stage." },
        { name: "hint", type: "string", default: '"Flick it up, or drop it straight in."', description: "Instruction under the stage." },
        { name: "onDiscard", type: "() => void", description: "Called when the ball lands in the bin. Delete for real here (or after an undo window)." },
        { name: "onRestore", type: "() => void", description: "Called by Undo; the sheet is back in place." },
        { name: "announce", type: "boolean", default: "true", description: "Read hits, misses and Undo in a polite live region. Turn off when many instances share a page." },
        { name: "className", type: "string", description: "Class of the outer element." },
      ],
    },
  ],
  handles: [
    "The sheet is a real button named \"Throw <file> in the bin\": a press, Enter or Space throws a shot straight up that always falls in, so the gesture is never required.",
    "Release speed comes from the last ~100ms of pointer samples and is capped; a slow release over the rim drops straight in, a flick flies, anything else floats back.",
    "Flight is a small physics loop (gravity, wall bounces, one floor bounce) with the frame step capped at 34ms, so a hidden tab does not teleport the ball.",
    "Pointer capture keeps the drag on the sheet; Escape or a cancelled pointer floats it back, and a drag never also counts as a press.",
    "Every frame writes transforms and facet points to the DOM directly; React only renders when the phase changes.",
    "Focus moves to Undo when the file lands, and back to the sheet after Undo, so it never falls to the page.",
  ],
  states: [
    { state: "Ready", moves: "Flat sheet under an open bin", timing: "static" },
    { state: "Held", moves: "Sheet follows the pointer and crumples with distance", timing: "per pointer move" },
    { state: "Flying", moves: "Ball arcs under gravity and spins", timing: "up to 1.6s" },
    { state: "Miss", moves: "Ball floats back and uncrumples; miss count goes up", timing: "330ms ease-out" },
    { state: "Hit", moves: "Ball sinks behind the bin front; deleted row rises in", timing: "175ms; --su-dur" },
    { state: "Reduced motion", moves: "A press or a drop over the bin deletes at once; flicks float back without flying", timing: "0ms" },
  ],
  worksWith: [
    { slug: "black-hole", title: "Black Hole", note: "A remove-and-undo effect for whole lists and grids." },
    { slug: "confirm-morph", title: "Confirm Morph", note: "The calm, in-place way to confirm a destructive action." },
  ],
  notes: [
    {
      title: "Style",
      paragraphs: [
        "A toy-like interaction for a single delete in a playful product. It takes a second or two per item by design, which is exactly why it does not belong where people delete many things.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The throw is a gesture on top of an ordinary button: keyboard, switch and screen-reader users press it and the file goes in on the first try. Undo is always offered.",
      ],
    },
  ],
  whenToUse: ["One file or item at a time, in a consumer app whose tone allows play."],
  whenNotToUse: [
    "Dense data UI, file managers and bulk deletes: use row actions with a selection and an undo toast.",
    "Irreversible deletes with no Undo: the game makes the action feel lighter than it is; use Confirm Morph or a dialog.",
    "Work tools where speed matters more than delight.",
  ],
};

export default meta;
