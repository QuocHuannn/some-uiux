import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "code-block",
  title: "Code Block",
  description: "Code for chat answers, docs and agent output: syntax colours without a highlighter dependency, a copy button, filename and language, line numbers, highlighted lines, wrapping and a fold for long output.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Tool call output",
    "Install commands",
    "Streaming logs",
    "Config snippets",
    "Diff review"
  ],
  examples: [
    {
      title: "Code Block",
      controls: [],
      registry: [
        "code-block"
      ],
    },
    {
      title: "Commands",
      controls: [],
      registry: [
        "code-block"
      ],
    },
    {
      title: "Long output, folded",
      controls: [],
      registry: [
        "code-block"
      ],
    },
    {
      title: "Diff",
      controls: [],
      registry: [
        "code-block"
      ],
    },
    {
      title: "Bring your own highlighter",
      controls: [],
      registry: [
        "code-block"
      ],
    }
  ],
  registry: [
    "code-block"
  ],
  props: [
    {
      rows: [
        {
          name: "code",
          type: "string",
          description: "The code. Leading blank lines and trailing whitespace are trimmed (trim={false} keeps them)."
        },
        {
          name: "language",
          type: "string",
          description: "tsx, ts, js, json, bash, css, html, python, yaml or diff are coloured. Any other name is shown in the header and left plain."
        },
        {
          name: "filename",
          type: "string",
          description: "Shown in the header, in mono."
        },
        {
          name: "lineNumbers",
          type: "boolean",
          default: "false",
          description: "A gutter that is not selectable, not copied and not read out."
        },
        {
          name: "highlightLines",
          type: "number | number[] | string",
          description: "Lines to mark: 3, [1, 4] or \"1,3-5\" (\"8-\" runs to the end). A left bar and tint, and \"Highlighted:\" for screen readers."
        },
        {
          name: "wrap / defaultWrap / onWrapChange",
          type: "boolean",
          default: "false",
          description: "Soft-wrap long lines. The Wrap toggle in the header is a pressed button."
        },
        {
          name: "wrapToggle",
          type: "boolean",
          default: "true",
          description: "Show the Wrap toggle."
        },
        {
          name: "collapseAfter",
          type: "number",
          description: "Fold longer code behind \"Show N more lines\" (aria-expanded). A block one or two lines over the limit stays open."
        },
        {
          name: "defaultExpanded",
          type: "boolean",
          default: "false",
          description: "Start unfolded."
        },
        {
          name: "copy / onCopy",
          type: "boolean / (code) => void",
          default: "true",
          description: "The Copy button copies the whole code, even folded, without line numbers. It announces \"Code copied\"."
        },
        {
          name: "highlight",
          type: "(code, language) => CodeLines",
          description: "Your own highlighter: tokens per line. See the Shiki example above."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Before the filename."
        },
        {
          name: "aria-label",
          type: "string",
          description: "Name of the scrollable code region when there is no filename."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "The code region is a tab stop, so a long line scrolls with the arrow keys. Wrap, Copy and Show more are buttons."
        }
      ]
    }
  ],
  handles: [
    "Colours the code with a built-in tokenizer that has no dependency, or with your own `highlight` function that returns tokens per line.",
    "Shows a header with `filename`, a language label or your own `label`, a copy button that reads \"Copied to clipboard\" after a press, and `onCopy`.",
    "Marks lines with `highlightLines` as a number, an array or a spec such as \"1,3-5\", and adds a gutter with `lineNumbers` that is never copied.",
    "Wraps long lines with a toggle or the `wrap` prop, and the scrolling code region takes focus so long lines are reachable by keyboard.",
    "Folds output longer than `collapseAfter` behind a \"Show N more lines\" button, and `animateFold` opens it with a height transition.",
    "Caps the height with `maxHeight` and with `follow` keeps the last line in view as streaming output grows, until the reader scrolls up."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
