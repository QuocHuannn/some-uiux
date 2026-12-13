import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "column-mapper",
  title: "Column Mapper",
  description: "Each column of the file goes to a field, with the reason for every guess and a mark on the ones to check. A Vietnamese file shows its phones normalised and asks about day and month when the dates cannot tell.",
  section: "Blocks",
  category: "CRM",
  usedFor: [],
  examples: [
    {
      title: "Column Mapper",
      controls: [],
      registry: [
        "column-mapper"
      ],
    },
    {
      title: "A Vietnamese customer list",
      controls: [],
      registry: [
        "column-mapper"
      ],
    }
  ],
  registry: [
    "column-mapper"
  ],
  props: [
    {
      rows: [
        {
          name: "columns",
          type: "SourceColumn[]",
          description: "From columnsOf(table): header, index and sample values."
        },
        {
          name: "fields",
          type: "TargetField[]",
          description: "The fields of your CRM. CONTACT_FIELDS has the usual ones with English and Vietnamese synonyms."
        },
        {
          name: "value / onChange",
          type: "ColumnMapping[]",
          description: "The mapping. Start it with suggestMapping(columns, fields, { saved, locale, country })."
        },
        {
          name: "required",
          type: "string[][]",
          default: "[[\"email\", \"name\", \"firstName\"]]",
          description: "Groups of fields; one of each group must be mapped."
        },
        {
          name: "country",
          type: "string",
          description: "\"VN\" reads phones as Vietnamese numbers and shows what changed."
        },
        {
          name: "phoneFixes",
          type: "Record<PhoneFix, number>",
          description: "From validateRows: how many values each fix touched."
        },
        {
          name: "onCreateField",
          type: "(column) => TargetField",
          description: "Offers Create a field. Leave out when the person may not create fields."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Mapping spreadsheet columns to fields with the reason for each guess.",
    "Imports that need a check on phones and day/month dates."
  ],
  whenNotToUse: [
    "A query on table columns: use [Table Query Builder](/docs/table-query-builder).",
    "The whole import: use [Import Wizard](/docs/template-import-wizard)."
  ]
};

export default meta;
