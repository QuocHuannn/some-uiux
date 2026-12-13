import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "document-extract",
  title: "Document Extract",
  description: "Typed fields read from a document, each linked to where it came from. A viewer on the left, Fields, JSON and Schema on the right. Values stream in with a confidence, hovering one lights its box on the page and the other way round, and anything doubtful is flagged with a reason and a confirm or edit step before Accept all.",
  section: "Blocks",
  category: "Review",
  usedFor: [],
  examples: [
    {
      title: "Document Extract",
      controls: [],
      registry: [
        "document-extract"
      ],
    },
    {
      title: "Your own viewer",
      controls: [],
      registry: [
        "document-extract"
      ],
    },
    {
      title: "Error and retry",
      controls: [],
      registry: [
        "document-extract"
      ],
    }
  ],
  registry: [
    "document-extract"
  ],
  props: [
    {
      rows: [
        {
          name: "document",
          type: "{ name, pages? }",
          default: "required",
          description: "The document: its name for the header and the number of pages (default 1)."
        },
        {
          name: "schema",
          type: "{ fields: FieldDef[] }",
          default: "required",
          description: "What to read. A field is { id, label, kind, required?, columns? } with kind text, date, amount, code, id or table. id is an IBAN-like value and gets its check digits tested; a table takes columns."
        },
        {
          name: "extract",
          type: "(doc, schema, signal) => AsyncIterable<ExtractEvent>",
          default: "required",
          description: "Your model call. Yield { path, value, confidence, source?, reason? } as each value is read: path is the field id, or table.row.column such as items.0.total; confidence is 0 to 1; source is { page, x, y, w, h } normalised to the page. Yield { usage: { cost } } for the footer. Honour signal. Throw to show the error state."
        },
        {
          name: "renderPage",
          type: "(page) => ReactNode",
          description: "The page content. We draw it at pageAspect and put the highlight layer over it. The demo renders plain HTML, so no PDF library is needed."
        },
        {
          name: "renderViewer",
          type: "({ page, pages, overlay }) => ReactNode",
          description: "Replace the whole viewer with your own (a PDF viewer, an image). Put overlay inside your page element, which needs position: relative; the boxes use fixed colours that read on a white page."
        },
        {
          name: "threshold",
          type: "number",
          default: "0.85",
          description: "A value below this is flagged. A reason from your model, or a failed check such as a bad date or IBAN, also flags it."
        },
        {
          name: "checks",
          type: "(state) => Record<path, reason>",
          description: "Checks across values, run when the extraction finishes. totalMatchesRows(table, column, total) is included: it flags a total that does not equal the sum of the rows."
        },
        {
          name: "onAccept / onChange",
          type: "(record) => void",
          description: "The typed record: amounts as numbers, dates as ISO, tables as arrays of rows. onAccept runs on Accept all; onChange on a confirm or an edit and when a run ends."
        },
        {
          name: "model / currency / pageAspect",
          type: "string / string / number",
          default: "- / USD / 0.77",
          description: "Neutral footer text, the currency used to show amounts, and the page width over height."
        },
        {
          name: "Keyboard",
          type: "Tab, Enter, Esc",
          description: "Tab moves through the fields and their Confirm and Edit buttons; focusing a value lights its box. Review moves to the next flagged field. In an edit, Enter saves and Esc cancels. Esc elsewhere stops a running extraction."
        },
        {
          name: "Motion",
          type: "arrival",
          description: "A new value rises in over 180 ms. Reduced motion shows it at once. Status is a coloured icon plus words, never colour alone, and progress is announced in a polite live region."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Turning invoices, forms or contracts into typed fields where a person must be able to check each value against the page.",
    "A review queue for model output: the doubtful values are flagged with a reason and a person confirms or fixes them before anything is saved."
  ],
  whenNotToUse: [
    "Showing where an AI answer got its facts from: use [Grounded Answer](/docs/grounded-answer).",
    "A plain table of records with sorting and filters: use [Data Table](/docs/data-table).",
    "Following the steps of one agent run: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;
