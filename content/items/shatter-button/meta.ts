import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "shatter-button",
  title: "Shatter Button",
  description:
    "A delete that breaks the row like a pane of glass. The button asks once; on the second press cracks spread from the spot you pressed, the row splits into shards cut along them, the shards tumble away and fade, and the gap closes. Undo plays it backwards, so the pieces fly up and fit together again.",
  section: "Components",
  category: "Actions",
  usedFor: ["Deleting one saved item, a place, a card or a draft, with an undo", "A demo or launch page where the delete itself should feel final", "Any row or card that can go, since the shards are copies of whatever it shows"],
  examples: [{ title: "Shatter Button", controls: ["Shards", "8 14 24", "List", "Put every place back"], registry: ["shatter-button", "button", "segmented-control"] }],
  registry: ["shatter-button"],
  props: [
    {
      title: "Shatter",
      rows: [
        { name: "children", type: "ReactNode", description: "The row or card that can break. Shards are clipped copies of its DOM, so text, icons and buttons break as they look." },
        { name: "broken / defaultBroken", type: "boolean", default: "false", description: "Deleted and waiting for undo, or whole. false again rebuilds the row." },
        { name: "onBrokenChange", type: "(broken: boolean) => void", description: "Receives true once a ShatterButton in this row is confirmed." },
        { name: "shards", type: "number", default: "14", description: "How many pieces. They are small near the press point and large at the edges." },
        { name: "closeGap", type: "boolean", default: "true", description: "Close the space the row took once the pieces have fallen, and open it again on restore." },
        { name: "focusAfter", type: "() => HTMLElement | null | undefined", description: "Where focus goes if it was inside the row when it broke, such as your Undo button. Default the next focusable element after the row." },
        { name: "onBroken / onRestored", type: "() => void", description: "After the pieces are gone and the space is collapsed; or after the row is back together and usable." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
    {
      title: "ShatterButton",
      rows: [
        { name: "children", type: "ReactNode", default: "\"Delete\"", description: "The resting label." },
        { name: "confirmText", type: "ReactNode", default: "\"Delete now\"", description: "Shown between the first and the second press. The two labels are stacked in one grid cell, so the button does not resize." },
        { name: "confirmHint", type: "string", default: "\"Press again to delete.\"", description: "Said politely when it starts waiting, and linked to the button as its description." },
        { name: "askFirst", type: "boolean", default: "true", description: "Wait for a second press. False breaks on the first." },
        { name: "armedFor", type: "number", default: "4000", description: "How long it waits for the second press, ms. Escape or moving focus away also stops waiting." },
        { name: "onConfirm", type: "() => void", description: "Runs when the delete is confirmed, right before the row breaks." },
        { name: "size / …button props", type: "ButtonSize", default: "\"sm\"", description: "Button sizes, plus any native button attribute such as aria-label or disabled. Outside a Shatter it is simply a two-step confirm button." },
      ],
    },
  ],
  handles: [
    "The row is cut into Voronoi cells around seeds packed near the press point, so pieces are small where it was hit and large at the edges",
    "A pointer press breaks from the pointer; Enter or Space breaks from the middle of the button",
    "Cracks draw outward for 140 ms while the row shivers, then the pieces tumble in 3D under gravity, nearest first and fastest, and fade as the gap closes",
    "Every part is one WAAPI animation of the same length, so undo is the same animations played backwards, and a change of mind mid-flight turns them around from where they are",
    "Once broken the row is inert and hidden from assistive technology, and focus inside it moves to the place you name",
  ],
  states: [
    { state: "First press", moves: "Label crossfades to the confirm text in the same width", timing: "120ms" },
    { state: "Break", moves: "Cracks draw out, the row shivers, shards fall and fade, the gap closes", timing: "about 1.1s" },
    { state: "Undo", moves: "The same motion backwards; the gap opens and the pieces meet", timing: "about 1.1s" },
    { state: "Reduced motion", moves: "No shards: the row fades out while its space shrinks; undo fades it in", timing: "220 to 320ms" },
  ],
  worksWith: [
    { slug: "confirm-morph", title: "Confirm Morph", note: "An in-place confirm with a countdown and undo, without the drama." },
    { slug: "undo-toast", title: "Undo Toast", note: "An undo that lives in a toast instead of beside the list." },
    { slug: "hold-button", title: "Hold Button", note: "When the action cannot be undone and needs a deliberate hold." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "ShatterButton is a native button. Its first press announces the confirm hint through a polite live region and links it as the description; waiting ends after armedFor, on Escape or when focus leaves, so a stray press never deletes.",
        "The pieces and the cracks are decorative copies and hidden from assistive technology. Once broken the row is inert, so Tab skips it, and focus that was inside it goes to focusAfter. Give it your Undo button, and after a restore put focus back on the row from onRestored.",
      ],
    },
  ],
  whenToUse: ["Deleting a single item with an undo, where an unmistakable end reassures people the delete really happened."],
  whenNotToUse: ["Bulk deletes, or rows people remove many of in a row: the effect wears thin; use [Confirm Morph](/docs/confirm-morph).", "Deletes that cannot be undone: use [Hold Button](/docs/hold-button) or a dialog."],
};

export default meta;
