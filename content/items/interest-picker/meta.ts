import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "interest-picker",
  title: "Interest Picker",
  description:
    "A sign-up question with many small answers. Picking a chip sends it up into a tray, where empty places show how many are still needed; pressing it there sends it back. Set the fewest and the most, group long lists, and let the button save.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["What do you like, at the end of a sign-up", "Topics for a newsletter or notifications", "Things to leave out: food, genres, neighbourhoods"],
  examples: [
    { title: "Interest Picker", controls: [], registry: ["interest-picker"] },
    { title: "Never on my plate", controls: [], registry: ["interest-picker"] },
    { title: "Street newsletter", controls: ["Connection"], registry: ["interest-picker"] },
  ],
  registry: ["interest-picker"],
  props: [
    {
      title: "InterestPicker",
      rows: [
        { name: "options", type: "InterestOption[]", default: "required", description: "{ value, label, icon?, group? }. Options with the same group stand together under its name." },
        { name: "title / description / headingLevel", type: "ReactNode / ReactNode / 2 | 3 | 4", default: "required / - / 3", description: "The question and a line of help." },
        { name: "value / defaultValue / onValueChange", type: "string[] / string[] / (picked) => void", description: "Picked values in the order they were picked." },
        { name: "min / max", type: "number", default: "3 / no limit", description: "The fewest to go on, and the most there is room for. 0 makes the question optional." },
        { name: "onContinue", type: "(picked) => void | Promise", description: "Return the promise of your save: the button waits, and if it rejects the picks stay and the button tries again." },
        { name: "continueLabel", type: "string | (count) => string", default: "\"Continue\"", description: "The button once there are enough. With a function, no picks can read Skip." },
        { name: "errorText / name / className", type: "string", description: "What to say when saving failed; a field name, to send the picks with a form." },
      ],
    },
  ],
  handles: [
    "Until there are enough picks the button says how many are missing, and pressing it goes to the first chip.",
    "When the tray is full the rest go dashed, and pressing one says to take something out first.",
    "Focus moves to the chip that took the place of the one that left, so several can be picked by pressing Enter again and again.",
    "Chips keep their size on both sides, so they travel without stretching. A new pick turns a glide round halfway.",
    "Picks cannot change while they are being saved.",
    "Values that are no longer in the options are ignored.",
  ],
  states: [
    { state: "Pick or take out", moves: "The chip crosses over, its plus becomes a cross, the others close the gap", timing: "410ms" },
    { state: "Not enough yet", moves: "Dashed places in the tray; the button is quiet and says how many", timing: "none" },
    { state: "Full", moves: "The rest go dashed", timing: "280ms" },
    { state: "Saving, failed", moves: "A spinner in the button; then one line under it", timing: "until answered" },
    { state: "Reduced motion", moves: "Chips change sides at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chip-group", title: "Chip Group", note: "Filters that stay where they are." },
    { slug: "onboarding-survey", title: "Onboarding Survey", note: "Several questions, one per step." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Every chip is a toggle button in one of two named lists, in the order you see them. Each change is announced with the count and what is still missing. The button that is not ready stays in the Tab order, so its label can be read."] },
  ],
  whenToUse: ["Seven to forty short answers, more than one allowed.", "You need a few answers, not all of them."],
  whenNotToUse: ["Two to six answers with a line of explanation each: use [Choice Cards](/docs/choice-cards).", "Hundreds of answers: use [Multi Select](/docs/multi-select) with search."],
};

export default meta;
