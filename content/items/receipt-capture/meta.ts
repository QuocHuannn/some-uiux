import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "receipt-capture",
  title: "Receipt Capture",
  description: "Snap or drop a receipt and an agent reads it. Its steps show live, then the amount large and each field with its confidence. The ones it is unsure of are flagged with a reason: here a service fee of 13.4% on a lunch in Saigon. Tap a field to confirm or fix it in a sheet; Save stays off until every flag is settled. Camera first on a phone, a drop zone on a desktop.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [],
  examples: [
    {
      title: "Receipt Capture",
      controls: [
        "Start on the sample",
        "Read again"
      ],
      registry: [
        "receipt-capture"
      ],
    }
  ],
  registry: [
    "receipt-capture"
  ],
  props: [
    {
      rows: [
        {
          name: "read",
          type: "(source, signal) => AsyncIterable<ReceiptEvent>",
          description: "Yields steps ({ type: \"step\", id, title, detail, status }) and fields ({ type: \"field\", field }). Stop when the signal aborts: Retake aborts it."
        },
        {
          name: "onSave",
          type: "(fields, source) => void | Promise",
          description: "Gets the settled fields. The button spins until it resolves."
        },
        {
          name: "fields",
          type: "string[]",
          default: "merchant, date, total, category, account",
          description: "The keys you expect, in order. Placeholders hold their place while reading."
        },
        {
          name: "threshold",
          type: "number",
          default: "0.85",
          description: "Fields under this confidence are flagged, as are fields with a reason."
        },
        {
          name: "samples / defaultSample",
          type: "ReceiptSample[] / string",
          description: "Ready-made receipts to try, and one to start on."
        },
        {
          name: "categories",
          type: "ExpenseCategory[]",
          default: "six defaults",
          description: "The category field is picked from these."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "\"New expense\"",
          description: "The heading."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Turning a photo of a receipt into an expense, with the agent's steps and its unsure fields flagged for a person.",
    "Any capture flow where a model reads a picture and a person confirms before it is saved."
  ],
  whenNotToUse: [
    "A long document with many typed fields and its source boxes: use [Document Extract](/docs/document-extract).",
    "Uploading files with no reading step: use [File Drop](/docs/file-drop)."
  ]
};

export default meta;
