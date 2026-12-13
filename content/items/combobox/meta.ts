import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "combobox",
  title: "Combobox",
  description: "A select with icons, descriptions, groups, search and multiple choice - for when a native select is not enough.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Pick an assignee",
    "Choose a model",
    "Tag a ticket",
    "Add reviewers",
    "Search a long list"
  ],
  examples: [
    {
      title: "Combobox",
      controls: [],
      registry: [
        "combobox"
      ],
    }
  ],
  registry: [
    "combobox"
  ],
  props: [
    {
      rows: [
        {
          name: "options",
          type: "ComboboxOption[]",
          description: "{ value, label, supportingText?, description?, keywords?, icon?, avatar?, dot?, disabled?, group? }. Same group → listed together under a header. keywords match the search without being shown."
        },
        {
          name: "option visuals",
          type: "avatar: string | ReactNode · dot: true | tone · icon",
          description: "One leading visual per row (avatar, then dot, then icon); the chosen one also shows in the trigger. A string avatar is an image URL."
        },
        {
          name: "supportingText / description",
          type: "string",
          description: "Muted text inline after the label (also searched), or a second line under it."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string | null - or string[] with multiple",
          description: "Controlled or not. Single choice closes on pick; multiple stays open and toggles."
        },
        {
          name: "multiple + display",
          type: "\"summary\" | \"tags\"",
          default: "\"summary\"",
          description: "Summary: first label and +N, Clear / Done footer. Tags: removable chips in the field with an inline search; Backspace removes the last."
        },
        {
          name: "searchable",
          type: "boolean",
          default: "false",
          description: "Search field at the top filters by label and supporting text (case and accents ignored); result counts are announced politely."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "28, 32 or 36px, the same scale as Input, Select and Button."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Leading glyph in the trigger when the chosen option has no visual (or nothing is chosen)."
        },
        {
          name: "placeholder / emptyText",
          type: "string / ReactNode",
          default: "\"Select…\" / \"No results\"",
          description: "Trigger text with no value; text when nothing matches."
        },
        {
          name: "id / name",
          type: "string",
          description: "id goes on the focusable control so <Field id> labels it; name submits the value(s) as hidden inputs."
        },
        {
          name: "disabled / invalid",
          type: "boolean",
          default: "false",
          description: "Invalid uses the field's red ring. Field's aria-describedby / aria-invalid / aria-required land on the control."
        },
        {
          name: "presentation",
          type: "\"popover\" | \"dialog\" | \"auto\"",
          default: "\"popover\"",
          description: "Dialog: a modal (bottom sheet below 640px) with a search field and the same rows; multiple keeps a draft until Done, Escape / Cancel discard it. Auto: dialog below 640px or on touch."
        },
        {
          name: "dialogTitle / dialogDescription",
          type: "ReactNode",
          default: "aria-label / label",
          description: "Heading and description of the dialog presentation."
        },
        {
          name: "aria-label",
          type: "string",
          description: "Needed only without a Field / <label for>. Keys: ↓ Enter Space open, ↑ opens at the end, ↑↓ PageUp PageDown move, Enter picks, Escape closes."
        },
        {
          name: "popupClassName",
          type: "string",
          description: "Classes on the list panel, e.g. min-w-[280px] when the trigger is narrower than the options."
        }
      ]
    }
  ],
  handles: [
    "Opens a listbox under the field with options that carry an icon, an avatar, a status dot, supporting text, a description and a group header.",
    "Filters as you type in a search field by label, supporting text and hidden keywords, ignoring case and accents.",
    "Runs in single mode, or in multiple mode with a summary trigger showing the first label and a count and Clear and Done in the footer, or display tags with removable chips and Backspace to remove the last.",
    "Moves with the arrows, Home, End, PageUp and PageDown, picks with Enter, and closes with Escape, with aria-activedescendant following the active option.",
    "Presents as a popover, as a modal Dialog with a search field, or auto, which picks the dialog below 640px or on touch.",
    "Submits one hidden input per selected value when name is set, and shows emptyText, default No results, when nothing matches."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The trigger shows the chosen value or the placeholder",
      timing: "none"
    },
    {
      state: "Popover open",
      moves: "The list fades in under the field",
      timing: "120ms, opacity only"
    },
    {
      state: "Active option",
      moves: "The highlight is placed on the row at once and does not glide",
      timing: "none, at once"
    },
    {
      state: "Dialog open",
      moves: "The dialog shows with a search field; multiple choices wait for Done",
      timing: "none"
    },
    {
      state: "Footer buttons",
      moves: "Clear and Done change colour on hover",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The popover appears at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "avatar",
      title: "Avatar",
      note: "Installed with it. An option's avatar string renders as a small circular Avatar."
    },
    {
      slug: "tag",
      title: "Tag",
      note: "Installed with it. Tags display uses Tag for each removable chip in the field."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
