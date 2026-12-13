import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-registry",
  title: "Prompt Registry",
  description: "One prompt and its numbered versions: labels such as production and staging that move with one click, a confirm before production changes with the diff size and how the numbers compare, a diff between any two versions, and calls, cost, score and latency per version.",
  section: "Blocks",
  category: "Evals & data",
  usedFor: ["Prompt versioning", "Deploying prompts", "Rolling back a prompt", "Comparing prompt versions", "Prompt management"],
  examples: [
    { title: "Prompt Registry", controls: ["Fail the next label change", "Reset"], registry: ["prompt-registry"] },
    { title: "Read-only", controls: [], registry: ["prompt-registry"] },
  ],
  registry: ["prompt-registry"],
  props: [
    {
      rows: [
        { name: "prompt", type: "PromptRecord", description: "id, name and versions. A version has version (1, 2, 3…), messages (role and content with {{variables}}), model, temperature, commitMessage, author, createdAt (ISO), labels and metrics (calls, costUsd, score 0–1, latencyMs)." },
        { name: "labels / defaultLabels", type: "Record<string, number>", description: "Which version each label is on; a label sits on one version at most. Pass labels to control them; defaultLabels (or the versions' own labels) to let the block keep them." },
        { name: "onLabelChange", type: "(label, version | null) => Promise | void", description: "A label moved to a version or was removed (null). The change shows at once; a rejection puts it back and shows the message. Without it the registry is read-only." },
        { name: "protectedLabels", type: "string[]", default: "[\"production\"]", description: "Labels that ask before they move and cannot be taken off a version, only moved to another." },
        { name: "labelOptions", type: "string[]", default: "[\"production\", \"staging\"]", description: "Labels offered in the menu even when no version has them yet." },
        { name: "defaultVersion", type: "number", description: "The version open at first. Default: the production one, else the newest." },
        { name: "className", type: "string", default: "h-[40rem]", description: "Sets the height too." },
        { name: "promptText / changeCount / variablesOf", type: "helpers", description: "The text a diff compares, lines added and removed between two versions, and the variables a version uses." },
      ],
    },
  ],
  handles: [
    "Lists every version newest first with its labels, commit message, author, time and calls; latest always marks the newest.",
    "Moves a label with one click from the Labels menu; the menu says where a label is now, so moving it is a decision, not a surprise.",
    "Asks before production moves: how many lines change, and score, cost per call and latency side by side with arrows and words, never colour alone. An older version is offered as Roll back.",
    "Shows the change at once and puts it back if saving fails, with the reason in a line under the header.",
    "Diffs the open version against production or any other version (unified or split), messages under their role and the model settings at the end.",
    "Highlights {{variables}} in the messages and lists them.",
    "Compares every version's calls, cost per call, score (with a bar) and latency in one table that scrolls inside itself on a phone.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The chosen version is open", timing: "none" },
    { state: "Pick a version", moves: "The details switch; the row stays in view", timing: "none" },
    { state: "Promote", moves: "A dialog with the change and the numbers; the button works, then production moves", timing: "dialog 180ms" },
    { state: "Label change fails", moves: "The label goes back; a line says why", timing: "none" },
  ],
  worksWith: [
    { slug: "prompt-editor", title: "Prompt Editor", note: "Where a new version is written." },
    { slug: "diff", title: "Inline Diff", note: "Draws the changes between two versions." },
    { slug: "experiment-compare", title: "Experiment Compare", note: "Checks a new version against the old one before it ships." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The version list is a listbox: arrows, J / K, Home and End move through it. On narrow screens it opens as a bottom sheet, with newer and older buttons beside it.",
        "Every label change and failure is announced in a polite live region; the promote dialog is a native dialog with focus on its main button.",
      ],
    },
  ],
  whenToUse: [
    "A team versions prompts outside the code and moves production and staging between versions.",
    "Rolling back a prompt quickly and seeing what would change before it happens.",
  ],
  whenNotToUse: [
    "Writing or filling a prompt: use [Prompt Editor](/docs/prompt-editor) or [Prompt Templates](/docs/prompt-templates).",
    "Running a new version against a dataset: use [Experiment Compare](/docs/experiment-compare).",
  ],
};

export default meta;
