import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "transactions-list",
  title: "Transactions List",
  description: "Spending grouped by day, the way a bank app shows it: a category tile, the merchant with its card and note, the amount with refunds in green, and a cue on charges that still need a receipt. Search, quick category chips and a filter sheet narrow it. On a desktop, tick rows and move them to a category together; on a phone, swipe a row left for Category and Receipt.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Card and bank activity",
    "Chasing missing receipts",
    "Tidying categories in bulk"
  ],
  examples: [
    {
      title: "Transactions List",
      controls: [
        "State",
        "Data Loading Empty",
        "Reset"
      ],
      registry: [
        "transactions-list"
      ],
    }
  ],
  registry: [
    "transactions-list"
  ],
  props: [
    {
      rows: [
        {
          name: "transactions",
          type: "Transaction[]",
          description: "id, merchant, date (YYYY-MM-DD), amount (negative is money out) and category, plus time, original ({ amount, currency } when it was paid in another currency), account, note, receipt and pending. A charge without receipt: true gets the receipt cue."
        },
        {
          name: "today",
          type: "string",
          description: "The day it is read on, YYYY-MM-DD. Today and Yesterday count from it."
        },
        {
          name: "categories",
          type: "ExpenseCategory[]",
          default: "six defaults",
          description: "id, label, color and a glyph name or icon. A row's category id picks its tile."
        },
        {
          name: "accounts",
          type: "string[]",
          default: "from the rows",
          description: "Accounts offered in the filter sheet."
        },
        {
          name: "currency / locale",
          type: "string / string",
          default: "\"USD\" / en-US",
          description: "How amounts are written."
        },
        {
          name: "filter / defaultFilter / onFilterChange",
          type: "TransactionFilter",
          default: "{}",
          description: "query, categories, accounts, missingReceipt, min, max, from and to. Control it to keep it in the URL."
        },
        {
          name: "onRecategorize",
          type: "(ids, category) => void",
          description: "Shows the bulk bar with row checkboxes on a desktop and the Category swipe action on a phone."
        },
        {
          name: "onAttachReceipt",
          type: "(t) => void",
          description: "The Add receipt cue and the Receipt swipe action."
        },
        {
          name: "onOpen",
          type: "(t) => void",
          description: "Makes each row a button."
        },
        {
          name: "onAdd",
          type: "() => void",
          description: "An Add expense button in the header and in the empty state."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Skeleton rows in place of the list."
        },
        {
          name: "quickCategories",
          type: "string[]",
          default: "the first four",
          description: "Category chips under the search box."
        },
        {
          name: "title / description",
          type: "ReactNode / ReactNode",
          default: "\"Activity\" / the count and total shown",
          description: "The heading (also the section's name for screen readers when it is a string) and the line under it."
        }
      ]
    }
  ],
  handles: [
    "Groups rows by day, newest first, with Today and Yesterday and the day's total, and later times first inside a day.",
    "Writes a foreign charge in its own currency under the merchant, refunds in green with a plus, and Pending beside the merchant.",
    "Searches merchant, note and card as you type, and counts the filters set on the Filters button.",
    "Lets you tick rows on a desktop and move them to a category together through a sheet.",
    "Slides a row left on a touch screen for Category and Receipt; a dots button, the arrow keys and Escape do the same with a keyboard.",
    "Shows skeleton rows while loading, and an empty state that offers Clear filters or Add expense."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A bank or card feed grouped by day, with search and filters, where people tidy categories and chase missing receipts.",
    "The recent activity on a spending home screen."
  ],
  whenNotToUse: [
    "Rows of any kind with sorting and column filters: use [Data Table](/docs/data-table).",
    "Recurring charges and renewals: use [Subscriptions](/docs/subscriptions)."
  ]
};

export default meta;
