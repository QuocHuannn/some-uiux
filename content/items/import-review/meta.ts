import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "import-review",
  title: "Import Review",
  description: "What will happen to every row before anything is written: problems fixed once per value, the same person combined inside the file, possible duplicates listed but never merged, and one policy for contacts that are already there.",
  section: "Blocks",
  category: "CRM",
  usedFor: [],
  examples: [
    {
      title: "Import Review",
      controls: [],
      registry: [
        "import-review"
      ],
    },
    {
      title: "Accents and phone numbers",
      controls: [],
      registry: [
        "import-review"
      ],
    }
  ],
  registry: [
    "import-review"
  ],
  props: [
    {
      rows: [
        {
          name: "validated",
          type: "Validated",
          description: "From validateRows(table, mapping, fields, { country, fixes })."
        },
        {
          name: "fixes / onFix",
          type: "ValueFixes / (key, value) => void",
          description: "A value for every row with that field and value; null skips those rows; undefined clears the fix."
        },
        {
          name: "clusters / possible",
          type: "Cluster[] / PossibleGroup[]",
          description: "From clusterRows(rows, [...DEFAULT_MATCH_RULES, ...POSSIBLE_RULES])."
        },
        {
          name: "decisions / onDecide",
          type: "Record<id, combine | apart>",
          default: "combine clusters, keep possible apart",
          description: "Per group."
        },
        {
          name: "existing / records",
          type: "ExistingMatch[] / Record<id, Rec>",
          description: "From your adapter's findMatches and records."
        },
        {
          name: "policy / onPolicyChange",
          type: "fill-empty | overwrite | skip | create",
          default: "\"fill-empty\"",
          description: "What happens to contacts already there."
        },
        {
          name: "picks / onPick",
          type: "Record<line, recordId>",
          description: "The contact a row updates when several match."
        },
        {
          name: "overrides / onOverride",
          type: "Record<line, Record<field, file | existing>>",
          description: "Sides picked in the compare sheet."
        },
        {
          name: "checking / checkError / onRetry",
          type: "boolean / string / () => void",
          description: "The match lookup's state."
        },
        {
          name: "country",
          type: "string",
          description: "\"VN\" shows phones as 0xx."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "The check before an import: problems per value, duplicates in the file and contacts already there.",
    "Deduplicating a list before it is written."
  ],
  whenNotToUse: [
    "Comparing two versions of a text: use [Revision History](/docs/revision-history).",
    "The whole import: use [Import Wizard](/docs/template-import-wizard)."
  ]
};

export default meta;
