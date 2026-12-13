import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "annotation-queue",
  title: "Annotation Queue",
  description: "A labelling workbench: the output to judge on one side, a rubric of scores, choices, yes / no and a note on the other. Keys move through the queue and pick scores, a navigator bar shows every item's state, and Push to dataset sends the labelled items on.",
  section: "Blocks",
  category: "Evals & data",
  usedFor: ["Human labelling", "Rubric scoring", "Building eval sets", "Quality review of model answers", "Collecting preference data"],
  examples: [
    { title: "Annotation Queue", controls: ["Session under way Fail the next push", "Reset"], registry: ["annotation-queue"] },
    { title: "Your own rubric", controls: [], registry: ["annotation-queue"] },
    { title: "Empty queue", controls: [], registry: ["annotation-queue"] },
  ],
  registry: ["annotation-queue"],
  props: [
    {
      rows: [
        { name: "items", type: "QueueItem[]", description: "The items in queue order: id, title, input, output, an optional expected answer, and details (label and value pairs such as model, latency, cost)." },
        { name: "criteria", type: "Criterion[]", description: "The rubric. A line is a scale (min, max, lowLabel, highLabel), a choice (options), a boolean or a note, with key, label, description and required. Every option is shown; the first nine of a line also get digit keys (1–9)." },
        { name: "annotations / defaultAnnotations", type: "Record<string, Annotation>", description: "By item id: values (by criterion key) and status (new, draft, done, skipped). Pass annotations to control them, or defaultAnnotations to let the block keep them." },
        { name: "onAnnotationChange", type: "(itemId, annotation) => void", description: "Every change: a value, Complete, Reopen, Skip. Save it on your side." },
        { name: "datasets", type: "QueueDataset[]", description: "Where the labelled items can go: id, name and rows. With onPush it adds Push to dataset." },
        { name: "onPush", type: "(datasetId, entries) => Promise | void", description: "Sends the items in the chosen scope (done; done and in progress; this item) with their values and status. A rejection shows its message in the dialog." },
        { name: "defaultItemId", type: "string", description: "The item open at first. Default: the first new or in-progress item." },
        { name: "title", type: "string", default: "\"Annotation queue\"", description: "The heading." },
        { name: "empty", type: "ReactNode", description: "Replaces the empty-queue state." },
        { name: "className", type: "string", default: "h-[40rem]", description: "Sets the height too." },
        { name: "queueProgress / pushEntries / criterionOptions", type: "helpers", description: "The same counts, push scope and option list on your side." },
      ],
    },
  ],
  handles: [
    "Shows the input, the output and the reference answer of one item at a time, with its model, latency and cost.",
    "Turns a rubric into controls: a row of numbered scores, choice chips, yes / no, and a note. Each line is a radio group, so arrows and digits work inside it and Tab moves from line to line.",
    "Marks the line the digit keys go to (the focused one, else the first without a value), so a person can score a whole item from the keyboard.",
    "Keeps required lines honest: Complete says what is missing and moves focus there instead of finishing.",
    "Moves on by itself: Complete and Skip open the next new or in-progress item, wrapping round the queue.",
    "Shows the whole queue in a navigator bar coloured by state (new, in progress, done, skipped, each with its own shape in the legend); click, drag or arrow keys jump to an item.",
    "Pushes done items, everything labelled, or the open item to a dataset, and says how many went where.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The first open item is there as it is", timing: "none" },
    { state: "Score", moves: "The option fills; the line's value reads on the right", timing: "colour 120ms" },
    { state: "Complete", moves: "The segment turns green and the next open item replaces this one", timing: "colour 120ms" },
    { state: "Navigate", moves: "The position box slides to the new segment", timing: "120ms, none with reduced motion" },
    { state: "Push fails", moves: "The dialog stays open with the message", timing: "none" },
  ],
  worksWith: [
    { slug: "dataset-manager", title: "Dataset Manager", note: "Where pushed items end up as rows." },
    { slug: "run-review-queue", title: "Run Review Queue", note: "Good or bad on whole agent runs, with tool calls." },
    { slug: "eval-suite", title: "Eval Suite", note: "Scores the same cases automatically." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "J and K move between items, 1 to 9 score the marked line, Command or Control Enter completes (it works inside the note too), X skips. Inside a line the arrows change the value, Backspace clears it, and pressing the chosen option again clears it as well.",
        "The navigator is a slider: arrows, Page Up / Down, Home and End. Progress and moves are announced in a polite live region.",
      ],
    },
  ],
  whenToUse: [
    "People score model outputs against a rubric you define, fast and from the keyboard.",
    "Turning labelled outputs into dataset rows for evals or fine-tuning.",
  ],
  whenNotToUse: [
    "Good or bad on whole agent runs with their tool calls: use [Run Review Queue](/docs/run-review-queue).",
    "Requests an agent is waiting on a person to approve: use [Agent Inbox](/docs/agent-inbox).",
  ],
};

export default meta;
