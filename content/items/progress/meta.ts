import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "progress",
  title: "Progress",
  description: "How far along something is - a bar or a ring, determinate or not. Built for agent runs and uploads.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Upload progress",
    "Eval run completion",
    "Budget used",
    "Setup steps",
    "Indexing jobs"
  ],
  examples: [
    {
      title: "Upload row",
      controls: [],
      registry: [
        "progress"
      ],
    },
    {
      title: "Sizes",
      controls: [],
      registry: [
        "progress"
      ],
    },
    {
      title: "Segments",
      controls: [],
      registry: [
        "progress"
      ],
    },
    {
      title: "Ring",
      controls: [],
      registry: [
        "progress"
      ],
    },
    {
      title: "Value label",
      controls: [],
      registry: [
        "progress"
      ],
    },
    {
      title: "Indeterminate",
      controls: [],
      registry: [
        "progress"
      ],
    },
    {
      title: "Right to left",
      controls: [],
      registry: [
        "progress"
      ],
    }
  ],
  registry: [
    "progress"
  ],
  props: [
    {
      rows: [
        {
          name: "label / aria-label",
          type: "ReactNode / string",
          description: "One is required. label is shown above the bar and names it (aria-labelledby)."
        },
        {
          name: "value / max",
          type: "number",
          default: "0 / 100",
          description: "Clamped into 0…max. role=progressbar with aria-valuenow / min / max / valuetext."
        },
        {
          name: "segments / readout / unit",
          type: "{ value, tone?, color?, label? }[] / boolean / string",
          default: "- / false / -",
          description: "A bar in parts over one max (value is ignored). readout writes “62% 24 of 39 issues” for the first part. Parts with a label have a tooltip, and aria-valuetext lists them all."
        },
        {
          name: "valueLabel",
          type: "\"right\" | \"bottom\" | \"top\" | \"none\"",
          default: "\"right\"",
          description: "Where the value text sits. top puts it on the label row."
        },
        {
          name: "format",
          type: "(value, pct) => string",
          default: "\"42%\"",
          description: "Value text, also aria-valuetext. Wins over formatOptions; use it for steps."
        },
        {
          name: "formatOptions / locale",
          type: "Intl.NumberFormatOptions / string",
          description: "Format the value with Intl: percent, currency, unit. style percent formats the share of max. The locale is \"en-US\" unless you pass one."
        },
        {
          name: "helper",
          type: "ReactNode",
          description: "A line under the bar, linked with aria-describedby."
        },
        {
          name: "indeterminate",
          type: "boolean",
          default: "false",
          description: "A band of light with a glow crosses the track (transform only, linear). Parked mid-rail under reduced motion. No aria-valuenow, aria-busy set."
        },
        {
          name: "tone",
          type: "\"neutral\" | \"accent\" | \"info\" | \"success\" | \"warning\" | \"danger\"",
          default: "\"neutral\"",
          description: "Fill colour."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "4, 6 or 8px track."
        },
        {
          name: "ProgressCircle.size",
          type: "\"sm\" | \"md\" | \"lg\" | number",
          default: "\"md\"",
          description: "20, 36 or 56px preset, or any px size (16, 24, 32). The stroke scales with it."
        },
        {
          name: "ProgressCircle.showValue",
          type: "boolean",
          default: "false",
          description: "Value in the middle (36px and up)."
        },
        {
          name: "ProgressCircle.label / aria-label",
          type: "string",
          description: "One is required: the ring has no visible label."
        }
      ]
    }
  ],
  handles: [
    "Draws a bar with a 4, 6 or 8px track, or a ring with ProgressCircle, from `value` out of `max`, clamped between 0 and 100 percent.",
    "Requires a `label` or an `aria-label`, so every bar has a name, and reports `aria-valuenow` and `aria-valuetext`.",
    "Places the value text right, bottom or top with `valueLabel`, or hides it, and formats it with `format` or `formatOptions` and `locale`.",
    "Shows a `helper` line under the bar for things like \"12.4 MB, about 20 seconds left\".",
    "Switches to `indeterminate` when the amount of work is unknown: a band of light crosses the bar and the ring turns with a short arc.",
    "Fills from the right inside dir=\"rtl\", and the ring fills clockwise from the top, counter-clockwise in rtl."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
