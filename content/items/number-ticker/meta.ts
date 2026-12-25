import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "number-ticker",
  title: "Number Ticker",
  description: "Digits that roll to the new value, for run costs, token counts and live metrics.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Number Ticker",
      controls: [
        "Add a step"
      ],
      registry: [
        "number-ticker"
      ],
    }
  ],
  registry: [
    "number-ticker"
  ],
  props: [
    {
      rows: [
        {
          name: "value",
          type: "number",
          description: "The number. Each change rolls the digits that differ."
        },
        {
          name: "from",
          type: "number",
          description: "Roll up from this the first time it comes into view. The server HTML and reduced motion show the final value, and a ticker already on screen when the page loads keeps it."
        },
        {
          name: "format",
          type: "Intl.NumberFormatOptions | (n) => string",
          description: "Currency, percent, compact, decimals, or your own formatter."
        },
        {
          name: "locale",
          type: "string",
          default: "\"en-US\"",
          description: "Locale for Intl.NumberFormat. Fixed by default so the server and the browser write the same number."
        },
        {
          name: "duration",
          type: "number (ms)",
          default: "900",
          description: "Time for a digit to roll; higher places settle a touch later."
        },
        {
          name: "prefix / suffix",
          type: "string",
          description: "Fixed text around the number."
        },
        {
          name: "Accessibility",
          type: "-",
          description: "Screen readers get the full text once; the animated layer is aria-hidden. prefers-reduced-motion shows the final text. Pauses offscreen, in hidden tabs and on paused."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Live metrics such as cost, tokens or counts that roll to the new value."
  ],
  whenNotToUse: [
    "A value against a limit: use [Usage Meter](/docs/usage-meter).",
    "Values that resolve once from noise: use [Decode Text](/docs/decode-text)."
  ]
};

export default meta;
