import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "badge",
  title: "Badge",
  description: "Small labels for state, versions, plans and counts: six tones, three sizes, icons, clickable filters, a remove button, and BadgeGroup for +N overflow.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Run status",
    "Plan labels",
    "Model names",
    "Beta flags",
    "Removable filters"
  ],
  examples: [
    {
      title: "Badge",
      controls: [
        "**Badge or Tag?** A badge describes something the system knows: a state, a version, a plan, a count. Its × is for occasional dismissing. A `Tag` holds values people type or pick, like filters, recipients or labels on a task. Tags come in a `TagGroup` with arrow-key focus, selection and Backspace to remove. If users build the list, use Tag."
      ],
      registry: [
        "badge"
      ],
    }
  ],
  registry: [
    "badge"
  ],
  props: [
    {
      rows: [
        {
          name: "tone",
          type: "\"neutral\" | \"accent\" | \"info\" | \"success\" | \"warning\" | \"danger\"",
          default: "\"neutral\"",
          description: "Colour of the badge."
        },
        {
          name: "variant",
          type: "\"soft\" | \"outline\" | \"solid\"",
          default: "\"soft\"",
          description: "Tinted fill, hairline outline, or solid fill for counts and highlights."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "20, 22 or 26px high."
        },
        {
          name: "shape",
          type: "\"rounded\" | \"pill\"",
          default: "\"rounded\"",
          description: "Softly rounded corners, or fully round ends."
        },
        {
          name: "dot",
          type: "boolean",
          default: "false",
          description: "Leading dot in the tone colour."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Leading glyph, logo (modelIcon) or tiny avatar, sized to the badge and hidden from screen readers."
        },
        {
          name: "onClick",
          type: "(e) => void",
          description: "Renders the badge as a button with a focus ring. Add aria-pressed for toggles."
        },
        {
          name: "onRemove",
          type: "() => void",
          description: "Adds a × button (its own tab stop). Never triggers onClick."
        },
        {
          name: "removeLabel",
          type: "string",
          default: "\"Remove <label>\"",
          description: "Accessible name of the × button."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Dims the badge and disables its buttons."
        },
        {
          name: "...props",
          type: "span / button attributes",
          description: "className, title, aria-label, ref…"
        }
      ]
    },
    {
      rows: [
        {
          name: "BadgeGroup max",
          type: "number",
          description: "Show at most this many badges; the rest fold into \"+N\" (never \"+1\"). Its tooltip lists them and a click shows all."
        },
        {
          name: "BadgeGroup size / shape",
          type: "BadgeSize / BadgeShape",
          default: "\"md\" / \"rounded\"",
          description: "Look of the \"+N\" badge: match your badges."
        },
        {
          name: "BadgeGroup aria-label",
          type: "string",
          description: "Names the row (role=\"group\")."
        }
      ]
    }
  ],
  handles: [
    "Offers six tones (neutral, accent, info, success, warning, danger) in three looks: soft, outline and solid.",
    "Comes in sizes sm, md and lg and in a rounded or full `pill` shape, with an optional leading `dot` or `icon`.",
    "Becomes a button when you pass `onClick`, with a focus ring, and supports `disabled` for both click and remove.",
    "Adds a small remove button with `onRemove`, named \"Remove <label>\" by default or by `removeLabel`, and a click on it never fires `onClick`.",
    "Stacks badges in BadgeGroup and folds the overflow behind a \"+N\" button that lists the hidden labels and reveals them when pressed.",
    "Never folds a single badge, since \"+1\" is no shorter than the badge itself."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Tone or variant change",
      moves: "Background, border and text colour change",
      timing: "180ms, ease out"
    },
    {
      state: "Hover on the remove button",
      moves: "The button background deepens",
      timing: "120ms, ease out"
    },
    {
      state: "Group expands",
      moves: "The hidden badges appear in place of the \"+N\" button",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Colour changes land at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. The \"+N\" button of BadgeGroup shows the hidden labels in one."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Pairs with it: pass a tiny decorative avatar as the leading `icon`."
    },
    {
      slug: "tag",
      title: "Tag",
      note: "Pairs with it: Badge states a status, Tag holds a value people pick or type."
    },
    {
      slug: "status-dot",
      title: "Status dot",
      note: "Pairs with it: a dot alone is enough where a label would be noise."
    }
  ],
  notes: [],
  whenToUse: [
    "Short status labels in a tone, such as Active, Failed or Beta."
  ],
  whenNotToUse: []
};

export default meta;
