import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-import-wizard",
  title: "Import Wizard",
  description: "A spreadsheet into the CRM, on its App Shell: upload, map columns, review problems and duplicates, set owners, confirm, then a real job with progress, a result with an error file, and an undo that tells you what it will do.",
  section: "Templates",
  category: "CRM apps",
  usedFor: ["Importing contacts from a spreadsheet", "Column mapping with duplicate review", "Moving a team from spreadsheets to a CRM", "A long import job with progress and undo"],
  examples: [
    {
      title: "Import Wizard",
      controls: [],
      registry: [
        "template-import-wizard"
      ],
    }
  ],
  registry: [
    "template-import-wizard"
  ],
  props: [
    {
      rows: [
        {
          name: "adapter",
          type: "ImportAdapter",
          default: "memoryImportAdapter",
          description: "Your backend: fields, members, findMatches, records, start, progress, result, cancel, previewUndo, undo."
        },
        {
          name: "members / fields",
          type: "Member[] / TargetField[]",
          default: "the demo team / CONTACT_FIELDS",
          description: "Who can own contacts and what a contact has."
        },
        {
          name: "country / locale",
          type: "string",
          description: "\"VN\" and \"vi\" for Vietnamese numbers, encodings and synonyms."
        },
        {
          name: "sample",
          type: "\"tradeShow\" | \"vietnamese\"",
          description: "Load a built-in file on the first render."
        },
        {
          name: "defaultStep",
          type: "number",
          default: "0",
          description: "Open on a later step (with sample)."
        },
        {
          name: "onImported",
          type: "() => void",
          description: "After an import and after an undo, to refresh your list."
        },
        {
          name: "onDone / onCancel",
          type: "(result | null) => void / () => void",
          description: "Open the contacts after the job (result.createdIds lists the new records), and Cancel before anything is written."
        },
        {
          name: "CrmImportFlow",
          type: "component",
          description: "The same wizard without the shell, for an app that has its own. The CRM template opens it from Contacts."
        },
        {
          name: "embedded / labelPrefix / layout",
          type: "boolean / string / page | fill",
          description: "As on the other templates."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "The import of a CRM: upload, map, review duplicates and problems, owners, then a job with undo.",
    "Moving a team from spreadsheets, including Vietnamese files with mixed phone formats and accents."
  ],
  whenNotToUse: [
    "Just a file drop zone: use [File Drop](/docs/file-drop).",
    "The CRM itself: use [CRM](/docs/template-crm)."
  ]
};

export default meta;
