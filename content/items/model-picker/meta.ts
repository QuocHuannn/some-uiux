import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-picker",
  title: "Model Picker",
  description: "Let the user pick which LLM or model to use for a run: provider logos, context size, price, speed and what each model is good at - searchable, grouped by provider, all by keyboard.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Model Picker",
      controls: [],
      registry: [
        "model-picker"
      ],
    }
  ],
  registry: [
    "model-picker"
  ],
  props: [
    {
      rows: [
        {
          name: "models",
          type: "ModelOption[]",
          description: "{ id, name, provider, description?, context?, price?: { input, output } (USD per 1M), speed?: \"fast\" | \"balanced\" | \"deep\", tags?, badge?, disabled?, disabledReason? }. Grouped by provider in your order. No vendor numbers are built in."
        },
        {
          name: "value / onValueChange",
          type: "string / (id, model) => void",
          description: "The picked model; the picker closes on pick."
        },
        {
          name: "presentation",
          type: "\"popover\" | \"dialog\"",
          default: "\"popover\"",
          description: "Dialog is modal and becomes a bottom sheet below 640px."
        },
        {
          name: "filters",
          type: "boolean",
          default: "true when models have tags",
          description: "Capability chips above the list; several chips narrow to models with all of them."
        },
        {
          name: "icons",
          type: "Record<id, ReactNode>",
          description: "Logos for models modelIcon doesn't know (by model id). Others get the provider logo from the name."
        },
        {
          name: "label / size / disabled",
          type: "string / \"sm\" | \"md\" / boolean",
          default: "\"Choose a model\" / \"md\"",
          description: "Trigger: logo, name and context size of the current model."
        },
        {
          name: "placeholder / emptyText",
          type: "string / ReactNode",
          default: "\"Search models\" / \"No models match.\"",
          description: "Search matches name, provider, tags and description; name hits rank first."
        },
        {
          name: "ModelList",
          type: "component",
          description: "The list without the trigger, for a settings page or your own dialog (same props minus presentation)."
        },
        {
          name: "a11y",
          type: "combobox + listbox",
          description: "Search box drives a grouped listbox (aria-activedescendant): ↑ ↓, PageUp/PageDown, Ctrl+Home/End, Enter picks, Esc closes. Disabled models are listed but skipped. Numbers are read out in words; the match count is announced."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Choosing a model where provider, context size, price and speed affect the choice.",
    "Long model lists that need search, groups and full keyboard use, in a popover or a dialog."
  ],
  whenNotToUse: [
    "Two or three fixed options with no details: use [Segmented Control](/docs/segmented-control).",
    "A generic searchable select for non-model data: use [Combobox](/docs/combobox)."
  ]
};

export default meta;
