import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "import-upload",
  title: "Import Upload",
  description: "The first step of an import: drop a CSV or Excel export, see it read the way you would read it, and fix the encoding, the separator or the header before any column is mapped. Vietnamese files saved in an old font are caught and converted on request.",
  section: "Blocks",
  category: "CRM",
  usedFor: [],
  examples: [
    {
      title: "Import Upload",
      controls: [
        "Vietnamese file",
        "Empty Read again"
      ],
      registry: [
        "import-upload"
      ],
    }
  ],
  registry: [
    "import-upload"
  ],
  props: [
    {
      rows: [
        {
          name: "onRead",
          type: "(read, file, opts) => void",
          description: "Every read: the first and each reread from the encoding, separator and header menus. read.status is ok, too-large, unreadable or legacy-font."
        },
        {
          name: "source",
          type: "File",
          description: "A file to read as if it was dropped, such as a sample."
        },
        {
          name: "read / file",
          type: "ReadResult / { name, size }",
          description: "Show a result you read yourself (on a server, say) instead of reading here."
        },
        {
          name: "locale",
          type: "string",
          description: "\"vi\" tries Windows-1258 before 1252 and looks for TCVN3 and VNI text."
        },
        {
          name: "limits",
          type: "ImportLimits",
          default: "50 MB, 200,000 rows",
          description: "Above them the block says so and asks for a smaller file or a server import."
        },
        {
          name: "accept",
          type: "string",
          default: "\".csv,.tsv,.txt\"",
          description: "File types for the picker."
        },
        {
          name: "sample",
          type: "ReactNode",
          description: "A line under the drop zone, such as links to sample files."
        },
        {
          name: "previewRows",
          type: "number",
          default: "5",
          description: "Rows in the preview."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "The first step of an import: read a CSV in the browser and fix encoding, separator and header.",
    "Files saved in Windows-1258, UTF-16 or an old Vietnamese font."
  ],
  whenNotToUse: [
    "Uploading any file: use [File Drop](/docs/file-drop).",
    "The whole import: use [Import Wizard](/docs/template-import-wizard)."
  ]
};

export default meta;
