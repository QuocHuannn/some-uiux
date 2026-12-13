import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "deal-pipeline",
  title: "Deal Pipeline",
  description: "A sales pipeline in stage columns. Each stage adds up its deals and their weighted value, and a deal moves by drag or with the keyboard, with every step announced.",
  section: "Blocks",
  category: "CRM",
  usedFor: [
    "Sales pipeline",
    "Renewals board",
    "Partner deals",
    "Hiring funnel",
    "Grants and bids"
  ],
  examples: [
    {
      title: "Deal Pipeline",
      controls: [
        "Won is filled by the system"
      ],
      registry: [
        "deal-pipeline"
      ],
    },
    {
      title: "Refusing a move",
      controls: [],
      registry: [
        "deal-pipeline"
      ],
    }
  ],
  registry: [
    "deal-pipeline"
  ],
  props: [
    {
      rows: [
        {
          name: "stages",
          type: "{ id, title, probability, tone?, locked? }[]",
          description: "The columns in order. probability (0 to 1) weights the stage's value. locked stages take no drops."
        },
        {
          name: "deals / defaultDeals",
          type: "Deal[]",
          description: "Controlled or initial deals. Array order is the order inside a stage. A deal whose stage is unknown is not shown."
        },
        {
          name: "onDealsChange",
          type: "(deals) => void",
          description: "Called with the new array after a move."
        },
        {
          name: "onMove",
          type: "(move: { deal, from, to, index }) => boolean | void",
          description: "After a drop. Return false to refuse; the deal goes back."
        },
        {
          name: "onDealOpen",
          type: "(deal) => void",
          description: "Click or Enter on a card."
        },
        {
          name: "today",
          type: "string",
          description: "ISO date. Close dates before it read overdue, within seven days soon. Without it nothing is marked."
        },
        {
          name: "currency",
          type: "string",
          default: "\"USD\"",
          description: "ISO 4217 code for amounts."
        },
        {
          name: "title / actions",
          type: "ReactNode",
          description: "Header title and right side."
        },
        {
          name: "columnMinWidth",
          type: "number",
          default: "256",
          description: "Narrowest a stage gets, in px; past that the board scrolls."
        },
        {
          name: "surface",
          type: "\"panel\" | \"none\"",
          default: "\"panel\"",
          description: "Draw its own card, or none for a page."
        },
        {
          name: "Deal",
          type: "{ id, stage, title, amount, company?, close?, owner?, lastTouch? }",
          description: "amount is in major units. close is YYYY-MM-DD. lastTouch is text you format."
        }
      ]
    }
  ],
  handles: [
    "Lays deals out in stage columns, each with its deal count, total value and weighted value (total times the stage's chance to close).",
    "Adds up the whole pipeline in the header: deals, total and weighted.",
    "Shows on each card the title, company, amount, close date, owner and last touch. A close date before today reads overdue, within a week reads soon.",
    "Moves a deal by drag (mouse anywhere on the card, touch and pen by the grip) or by keyboard: Space lifts it, arrows move it, Space or Enter drops it, Escape puts it back.",
    "Announces every step to a screen reader: picked up, new stage and position, dropped, cancelled or refused.",
    "Lets onMove refuse a move, locks a stage that people should not fill by hand, and works controlled or uncontrolled."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing plays; the board paints as it is",
      timing: "none"
    },
    {
      state: "Deal lands in a stage",
      moves: "The card glides from its old slot to the new one; cards that make room in both columns shift with it (translate only)",
      timing: "280ms, ease in-out"
    },
    {
      state: "Totals change",
      moves: "Counts, totals and weighted values count to the new number",
      timing: "280ms, ease out"
    },
    {
      state: "Lifted by keyboard",
      moves: "The card shows a ring and sits in the slot it would drop into",
      timing: "none"
    },
    {
      state: "Dragging",
      moves: "A floating copy follows the pointer 1:1 with no transition; the card dims in the slot it would drop into and the cards around it make room",
      timing: "none while following"
    },
    {
      state: "Column under the card",
      moves: "The column background steps up a shade",
      timing: "120ms, ease out"
    },
    {
      state: "Move refused",
      moves: "The deal goes back and the status line says so",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Cards snap into place and numbers change at once; nothing else differs",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "record-header",
      title: "Record Header",
      note: "Open a deal to see its record in a panel or page."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "The owner on each card."
    },
    {
      slug: "badge",
      title: "Badge",
      note: "Tag a deal's risk or source in a custom card."
    }
  ],
  notes: [],
  whenToUse: [
    "A sales or renewals pipeline where each stage has a chance to close and the weighted value matters.",
    "Any staged list of things with an amount: partner deals, bids, hiring offers."
  ],
  whenNotToUse: [
    "Task boards with WIP limits and swimlanes: use [Kanban Board](/docs/kanban-board).",
    "A flat sortable list of deals: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
