import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gen-ui-frame",
  title: "Gen UI frame",
  description: "Lets an agent answer with an interface instead of a paragraph. It streams a JSON spec, and the frame builds the real components from it as the spec arrives: stats, a table, a chart, a form, buttons. Only whitelisted types are drawn, nothing is evaluated, clicks go back to the agent, and a view spec toggle shows the JSON beside the result.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Gen UI frame",
      controls: [],
      registry: [
        "gen-ui-frame"
      ],
    },
    {
      title: "Unknown types and bad props",
      controls: [],
      registry: [
        "gen-ui-frame"
      ],
    },
    {
      title: "Your own type",
      controls: [],
      registry: [
        "gen-ui-frame"
      ],
    }
  ],
  registry: [
    "gen-ui-frame"
  ],
  props: [
    {
      rows: [
        {
          name: "specrequired",
          type: "string | object | null",
          default: "required",
          description: "The spec as JSON text, as much as has arrived (any prefix of a valid document works), or an object. A node is { type, id?, ...props, children? }."
        },
        {
          name: "streaming",
          type: "boolean",
          default: "false",
          description: "The agent is still sending. New nodes fade in, and the controls are disabled until it ends, so a half-built form cannot be sent."
        },
        {
          name: "registry",
          type: "Record<string, renderer | { render, spec? }>",
          description: "Adds a type or replaces a built-in one. A renderer gets { node, children, ctx }. With `spec` ({ props: { name: check }, container }) its props are checked; without it every plain JSON prop is passed through."
        },
        {
          name: "onAction",
          type: "(action: GenUiAction) => void",
          description: "A button was pressed: { action, id, label?, payload?, values }. `values` holds every field in the frame by name, so the agent sees what the person entered."
        },
        {
          name: "onValuesChange",
          type: "(values) => void",
          description: "A field changed, or fields appeared as the spec grew."
        },
        {
          name: "showSpec / defaultShowSpec / onShowSpecChange",
          type: "boolean / boolean / (show) => void",
          default: "false",
          description: "The View spec toggle. The JSON sits beside the UI from 672px of frame width up and below it under that. While streaming it is the raw text; when whole, formatted JSON with the issues listed under it."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "Generated interface",
          description: "The heading and the name of the region."
        },
        {
          name: "empty",
          type: "ReactNode",
          description: "Shown before anything has arrived."
        },
        {
          name: "specMaxHeight",
          type: "number",
          default: "420",
          description: "Height cap of the spec pane."
        },
        {
          name: "Built-in types",
          type: "whitelist",
          description: "stack, card, text, badge, stat, table, chart, input, textarea, select, switch, button, divider. Each has a schema in DEFAULT_SPECS: unknown props are dropped, bad values are dropped, sizes are capped (200 nodes, 8 levels, 200 table rows, 2,000 characters of text) and every drop is an issue."
        },
        {
          name: "Safety",
          type: "no eval",
          description: "A spec is data. There is no HTML, no style, no link and no event handler in the vocabulary, text is drawn as text, and keys such as __proto__ are skipped by the parser. A type that is not registered draws its name and none of its props."
        },
        {
          name: "parsePartial / validateSpec",
          type: "functions",
          description: "The parser and validator on their own, from gen-ui-frame. parsePartial(text) gives { value, complete, error? } for any prefix; validateSpec(value, { complete, specs }) gives { tree, issues, count }."
        },
        {
          name: "Motion",
          type: "arrival",
          description: "A node that mounts while streaming fades and rises 4px in 180 ms, staggered by 40 ms for at most four nodes per update. A static spec, a re-render and a changed prop play nothing. Reduced motion is instant."
        },
        {
          name: "a11y",
          type: "region",
          description: "The frame is a named region and aria-busy while streaming. The build status is read once, when the stream ends, not on every chunk. The View spec button is a toggle (aria-pressed) that controls the pane. Fields have labels and a disabled state, never colour alone."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "An agent that should answer with something to use: a batch to review, a form to fill, a chart to read, not a paragraph about it.",
    "A chat turn where the interface is not known in advance and must be built from what the agent decides to show, safely."
  ],
  whenNotToUse: [
    "A canvas for a document or code the agent is writing: use [Artifact Canvas](/docs/artifact-canvas).",
    "An answer where each sentence is tied to its source: use [Grounded Answer](/docs/grounded-answer).",
    "A fixed form you design yourself: use [Input](/docs/input)."
  ]
};

export default meta;
