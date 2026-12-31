import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "type-to-delete",
  title: "Type to Delete",
  description:
    "Confirm a deletion by typing the name of the thing. Every right letter drops out of the name and lands on the field; a wrong one shakes the letter it should have been, and deleting brings letters back up. Works with paste, input methods, accents and emoji, waits for the server, and can offer an undo.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: ["Deleting a project, a workspace or an album", "Anything that cannot be brought back", "A pause that still feels light"],
  examples: [
    { title: "Type to Delete", controls: [], registry: ["type-to-delete"] },
    { title: "Accents, spaces and emoji", controls: [], registry: ["type-to-delete"] },
    { title: "When the server says no", controls: ["Server"], registry: ["type-to-delete"] },
  ],
  registry: ["type-to-delete"],
  props: [
    {
      title: "TypeToDelete",
      rows: [
        { name: "name", type: "string", default: "required", description: "What has to be typed. Another name starts over with an empty field." },
        { name: "title / description / headingLevel", type: "ReactNode / ReactNode / 2 | 3 | 4", default: "\"Delete this for good?\" / - / 2", description: "The question, and what goes with the thing." },
        { name: "matchCase", type: "boolean", default: "false", description: "Capitals have to match too. Accents always do." },
        { name: "onDelete", type: "() => void | Promise", description: "Return the promise of the deletion: the button waits. If it rejects, its message is shown and the letters stay down for another try." },
        { name: "onUndo", type: "() => void | Promise", description: "Offers Undo afterwards. The letters climb back into the name." },
        { name: "onCancel", type: "() => void", description: "Shows a Cancel button." },
        { name: "defaultValue", type: "string", default: "\"\"", description: "What is already in the field." },
        { name: "labels", type: "Partial<TypeToDeleteLabels>", description: "Every word it says: field, submit, cancel, undo, wrong, extra, accent, ready, done, failed." },
      ],
    },
  ],
  handles: [
    "The field keeps exactly what was typed, wrong letters too, so nothing fights the keyboard and mistakes are fixed as in any field.",
    "A letter still missing its accent is not called wrong: that is how it starts on many keyboards.",
    "Curly quotes, long dashes and hard spaces that a phone or a document put in count as the plain ones.",
    "An emoji of several parts falls in one piece. Arabic and Hindi fall word by word, because their letters join.",
    "A long name gets smaller and wraps; letters pile up on each other instead of passing through.",
  ],
  states: [
    { state: "Right letter", moves: "It drops, bounces once and lies where it fell", timing: "about 350ms" },
    { state: "Pasted name", moves: "The letters come down in a quick run from the left", timing: "up to 850ms" },
    { state: "Wrong letter", moves: "The letter that should come shakes and its line turns red", timing: "340ms" },
    { state: "Deleted letter", moves: "It flies back to its place in the name", timing: "about 400ms" },
    { state: "Done", moves: "The heap falls through the floor and the card closes up to one line", timing: "about 650ms" },
    { state: "Refused", moves: "The heap hops, and the reason is written under the field", timing: "about 400ms" },
    { state: "Reduced motion", moves: "Letters change place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "delete-account", title: "Delete Account", note: "The whole way out: reasons, export, grace period." },
    { slug: "responsive-dialog", title: "Responsive Dialog", note: "To ask over the page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a plain text input named with what to type. The falling letters are decoration and hidden from screen readers; what is wrong, what comes next and when the name matches is written under the field and read out.",
        "After deleting, focus moves to Undo or to the message. After undoing it is back in the field.",
      ],
    },
  ],
  whenToUse: ["Something large goes for good and a second click is not enough of a pause."],
  whenNotToUse: ["It can be undone easily: delete at once and use [Undo Toast](/docs/undo-toast).", "A small thing in a list: use [Hold Button](/docs/hold-button).", "Closing an account with its steps and grace period: use [Delete Account](/docs/delete-account)."],
};

export default meta;
