import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "import-job",
  title: "Import Job",
  description: "The end of an import: a confirm with the same numbers as the review, the job with its phase, progress and cancel, a result that leads with what failed and offers the error file, and an undo that says what it will remove, put back and keep before you confirm.",
  section: "Blocks",
  category: "CRM",
  usedFor: [],
  examples: [
    {
      title: "Import Job",
      controls: [
        "Slow backend A teammate edits after",
        "Start over"
      ],
      registry: [
        "import-job"
      ],
    }
  ],
  registry: [
    "import-job"
  ],
  props: [
    {
      rows: [
        {
          name: "adapter",
          type: "ImportAdapter",
          description: "start, progress, result, and optionally cancel, previewUndo and undo. memoryImportAdapter is a working one in memory."
        },
        {
          name: "plan",
          type: "ImportPlan",
          description: "From buildPlan: the writes and the totals."
        },
        {
          name: "source",
          type: "string",
          default: "\"the file\"",
          description: "The file name, for the copy and the error file's name."
        },
        {
          name: "noun",
          type: "[string, string]",
          default: "[\"contact\", \"contacts\"]",
          description: "What is imported."
        },
        {
          name: "details",
          type: "string[]",
          default: "[]",
          description: "The policy and the owner method, under the confirm."
        },
        {
          name: "errorFile",
          type: "(rows) => string",
          description: "Builds the CSV of rows not imported. errorFile(table, rows) from import-core keeps the original columns and adds the reason."
        },
        {
          name: "onStateChange / onResult / onUndone",
          type: "callbacks",
          description: "confirm, running, result, undone; the result; the undo report."
        },
        {
          name: "onOpen",
          type: "() => void",
          description: "Shows Open the contacts on the result and Back to the contacts after an undo."
        },
        {
          name: "title",
          type: "boolean",
          default: "true",
          description: "false drops the block's own heading on the running and undone states, for a page whose header already says it (the template does)."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "The end of a bulk import: confirm, progress, result with an error file and undo.",
    "Any bulk change that needs an honest undo."
  ],
  whenNotToUse: [
    "A plain progress bar: use [Progress](/docs/progress).",
    "The whole import: use [Import Wizard](/docs/template-import-wizard)."
  ]
};

export default meta;
