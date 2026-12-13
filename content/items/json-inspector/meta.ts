import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "json-inspector",
  title: "JSON Inspector",
  description: "Read, search and quote JSON: webhook bodies, API responses and tool results. A tree that folds at any level, a search across keys and values with next and previous, Copy path and Copy value for the focused node, full keyboard control and a list that stays fast at thousands of lines. Text that does not parse shows where it breaks. The diff and schema layer adds a diff of two versions and schema hints.",
  section: "Blocks",
  category: "Runs & traces",
  variants: [
    {
      title: "JSON Inspector",
      description: "Read a JSON payload as a tree: fold any level, search keys and values with next and previous, copy the path or the value of the focused node, move with the keyboard, and see where broken JSON breaks."
    },
    {
      title: "JSON inspector, diff and schema",
      description: "The diff and schema layer of the JSON inspector: a diff of two versions as one tree with added, removed and changed nodes and old to new inline, step through the changes, and schema hints that show the expected type and flag values that do not fit."
    }
  ],
  usedFor: [
    "Webhook payload",
    "API response",
    "Tool call result",
    "Event log entry",
    "Config review"
  ],
  examples: [
    {
      title: "JSON Inspector",
      controls: ["Open levels", "1 2 All", "Path prefix", "None $ body", "Search"],
      registry: ["json-inspector"],
    },
    {
      title: "Thousands of lines",
      controls: [],
      registry: ["json-inspector"],
    },
    {
      title: "Broken JSON",
      controls: ["Problem", "Missing comma Trailing comma Single quotes Cut off"],
      registry: ["json-inspector"],
    },
    {
      title: "Diff two versions",
      controls: ["Only changes Match items by id"],
      registry: ["json-inspector-diff"],
    },
    {
      title: "Schema hints",
      controls: ["Types on every row"],
      registry: ["json-inspector-diff"],
    }
  ],
  registry: [
    "json-inspector",
    "json-inspector-diff"
  ],
  props: [
    {
      rows: [
        {
          name: "value",
          type: "unknown",
          description: "A parsed value. Takes precedence over text."
        },
        {
          name: "text",
          type: "string",
          description: "Raw JSON. Text that does not parse shows the broken state with the line and column."
        },
        {
          name: "defaultExpandDepth",
          type: "number",
          default: "2",
          description: "Levels open on first render. A new value resets the tree to this."
        },
        {
          name: "height",
          type: "number",
          default: "360",
          description: "Height of the tree in px. The list scrolls inside it and shrinks for a short value."
        },
        {
          name: "label / meta",
          type: "ReactNode",
          description: "A name for the payload and something after it, such as a status or a size."
        },
        {
          name: "searchable",
          type: "boolean",
          default: "true",
          description: "The search field with a match count and next and previous."
        },
        {
          name: "pathRoot",
          type: "string",
          default: "\"\"",
          description: "A prefix for copied paths: \"$\" gives $.data.items[0]."
        },
        {
          name: "onCopy",
          type: "(what: \"path\" | \"value\", text) => void",
          description: "After a copy from the footer or the c and p keys."
        },
        {
          name: "onFocusPath",
          type: "(path: (string | number)[]) => void",
          description: "The focused node changed."
        },
        {
          name: "decorate",
          type: "(row) => { after?, tone? }",
          description: "Content at the end of a row and an error or warning tint. The schema hints use it."
        },
        {
          name: "banner",
          type: "ReactNode",
          description: "Content between the toolbar and the tree."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
