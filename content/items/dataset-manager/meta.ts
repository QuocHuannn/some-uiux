import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dataset-manager",
  title: "Dataset Manager",
  description: "The eval datasets of a project: a list with row counts and the last change, a table of input, expected and metadata rows, a row editor that keeps every saved version, CSV / JSONL / JSON upload with a column preview, rows copied from finished traces, and export.",
  section: "Blocks",
  category: "Evals & data",
  usedFor: ["Eval datasets", "Golden sets", "Regression cases from traces", "Fine-tune training data", "Labelled examples"],
  examples: [
    { title: "Dataset Manager", controls: ["Fail the next import", "Reset"], registry: ["dataset-manager"] },
    { title: "A dataset open", controls: [], registry: ["dataset-manager"] },
    { title: "First dataset", controls: [], registry: ["dataset-manager"] },
  ],
  registry: ["dataset-manager"],
  props: [
    {
      rows: [
        { name: "datasets / defaultDatasets", type: "Dataset[]", description: "The datasets: id, name, description, rows, updatedAt (ISO) and usedBy (how many evals read it). Pass datasets to control them, or defaultDatasets to let the block keep them." },
        { name: "onDatasetsChange", type: "(datasets) => void", description: "Every change: rows uploaded, added from traces, edited (a new version), deleted, or a dataset created. Save it on your side." },
        { name: "defaultOpenId", type: "string | null", default: "null", description: "The dataset open at first. null shows the list." },
        { name: "traces", type: "TraceCandidate[]", description: "Finished traces (id, title, input, output, createdAt, model) a person can copy in as rows. Adds From a trace; a trace already in the dataset cannot be added twice." },
        { name: "onImport", type: "(dataset, rows) => Promise | void", description: "Called before uploaded or traced rows are added. A rejection keeps the dialog open with its message and adds nothing." },
        { name: "onExport", type: "(dataset, format, text, rows) => void", description: "Replaces the file download. The CSV or JSONL text is already built from the selected rows, or all rows when none are selected." },
        { name: "title", type: "string", default: "\"Datasets\"", description: "The heading of the list." },
        { name: "className", type: "string", default: "h-[40rem]", description: "Sets the height too." },
        { name: "parseUpload / guessRoles / toRows / exportRows", type: "helpers", description: "The same parsing, column guess and export on your side, for a server import or a job." },
      ],
    },
  ],
  handles: [
    "Lists datasets with their size, last change and how many evals read them; search narrows the list and New dataset checks the name is free.",
    "Shows a dataset as a table of input, expected and metadata that drops columns as the space shrinks, keeping the input and a one-line expected under it on a phone.",
    "Reads CSV (quoted fields, line breaks in quotes), JSONL and JSON lists, guesses which column is the input and which the expected answer, and lets the person change each column before anything is added.",
    "Says exactly what is wrong with a file (line 7 is not valid JSON, no header row, two input columns) and leaves records with an empty input out, counting them.",
    "Keeps every saved version of a row: an earlier one can be read and restored as a new version, never overwritten.",
    "Validates metadata as a JSON object of text, numbers and true / false before it saves.",
    "Never loses typing: closing the editor any way (Close, Escape, a tap outside the sheet, another row) keeps the unsaved changes, marks the row Unsaved changes, and brings them back when it opens again.",
    "Keeps imported values as they were: a metadata cell becomes a number only when it prints back the same, so zip codes like 02134 and versions like 1.10 stay text.",
    "Copies finished traces in as rows, with their output as the expected answer or not, and never adds the same trace twice.",
    "Exports the selection, or every row, as CSV with a column per metadata key or as JSONL.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The list or the open dataset is there as it is", timing: "none" },
    { state: "Open a dataset", moves: "The table replaces the list; focus moves to its name", timing: "none" },
    { state: "Open a row", moves: "The editor opens beside the table, or as a sheet from the right on narrow screens", timing: "none / sheet 220ms" },
    { state: "Upload", moves: "The drop zone turns into the column map", timing: "none" },
    { state: "Import fails", moves: "The dialog stays with the message; nothing is added", timing: "none" },
    { state: "Save a row", moves: "The version count goes up; the editor shows the new latest", timing: "none" },
  ],
  worksWith: [
    { slug: "eval-suite", title: "Eval Suite", note: "Runs the cases a dataset holds." },
    { slug: "annotation-queue", title: "Annotation Queue", note: "Labels traces before they are pushed into a dataset." },
    { slug: "file-drop", title: "File Drop", note: "The upload zone." },
    { slug: "run-review-queue", title: "Run Review Queue", note: "Turns graded runs into eval cases." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every dataset and every row opens from a real button, so Tab, Enter and Space reach them; the selection checkboxes have their own names (Select row 3). Focus goes to the dataset's name when it opens and back to its row in the list when you go back.",
        "Upload, trace and delete are dialogs on the native dialog element (focus is trapped, Escape closes). Results such as Imported 24 rows are announced in a polite live region; file and import errors use role=alert.",
      ],
    },
  ],
  whenToUse: [
    "A team keeps the cases its evals run on and wants to upload, fix and grow them without a script.",
    "Turning real conversations into test cases, with the answer they should have had.",
  ],
  whenNotToUse: [
    "Running the cases and reading scores: use [Eval Suite](/docs/eval-suite).",
    "A person labelling items one by one with a rubric: use [Annotation Queue](/docs/annotation-queue).",
    "Generic tables with sorting and server paging: use [Data Table](/docs/data-table).",
  ],
};

export default meta;
