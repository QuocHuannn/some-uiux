import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "animated-number",
  title: "Animated Number",
  description: "A number whose changed digits roll like an odometer to the new value. Only the digits that change turn, up or down through the digits between, and a carry travels from the right one place at a time, so a live metric reads as a figure that ticks, not text that swaps.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Live run counts",
    "Spend totals",
    "Success rate",
    "Token counters"
  ],
  examples: [
    {
      title: "Animated Number",
      controls: [],
      registry: [
        "animated-number"
      ],
    },
    {
      title: "Formats",
      controls: [],
      registry: [
        "animated-number"
      ],
    },
    {
      title: "Live KPI card",
      controls: [],
      registry: [
        "animated-number"
      ],
    }
  ],
  registry: [
    "animated-number"
  ],
  props: [
    {
      rows: [
        {
          name: "valuerequired",
          type: "number",
          default: "required",
          description: "The number to show. A change rolls the digits that differ."
        },
        {
          name: "format",
          type: "Intl.NumberFormatOptions | (n) => string",
          default: "grouped integer",
          description: "Currency, percent, decimals, compact or signDisplay through Intl, or your own formatter. Only ASCII digits roll; separators, signs and symbols stay put."
        },
        {
          name: "locale",
          type: "string",
          default: "\"en-US\"",
          description: "Passed to Intl.NumberFormat. Fixed by default so the server and the browser write the same number."
        },
        {
          name: "prefix / suffix",
          type: "string",
          description: "Text before or after the number, not animated."
        },
        {
          name: "Direction",
          type: "-",
          description: "Digits roll up when the value rose and down when it fell. A new leading digit rolls in from 0; a lost one rolls out on the carry and its width closes after."
        },
        {
          name: "Motion",
          type: "420 ms, 40 ms a place",
          description: "Each digit turns over the travel tier (420 ms); the carry starts one place after another from the right, 40 ms apart and 240 ms at most. Transform only, and only when the value changes: nothing on first render or on an identical value. With reduced motion the new digits just appear."
        },
        {
          name: "a11y",
          type: "text",
          description: "Screen readers get the final text, never the roll."
        }
      ]
    }
  ],
  handles: [
    "Rolls only the digits that changed, upward when the value rose and downward when it fell, while separators and signs stay put.",
    "Formats with `Intl.NumberFormat` options for currency, percent and decimals, or with a function you pass as `format`, in the `locale` you choose.",
    "Adds `prefix` and `suffix` text such as \"$\" or \" runs\" that is shown next to the number and never rolls.",
    "Keys each digit by its place from the right, so a new leading digit appears without reshuffling the others.",
    "Uses tabular figures so a rolling digit keeps the width of the resting one and the line does not shift.",
    "Hands screen readers the final text in a hidden span and hides the rolling digits from them."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The number paints as it is",
      timing: "none"
    },
    {
      state: "Value rises",
      moves: "The changed digits roll upward",
      timing: "280ms, ease out"
    },
    {
      state: "Value falls",
      moves: "The changed digits roll downward",
      timing: "280ms, ease out"
    },
    {
      state: "Same value",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The new digits appear at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chart",
      title: "Chart",
      note: "Pairs with it: roll a headline total above a chart of the same series."
    },
    {
      slug: "usage-meter",
      title: "Usage meter",
      note: "Pairs with it: roll the spent amount next to the meter that shows the budget."
    }
  ],
  notes: [],
  whenToUse: [
    "A live metric that updates in place: runs, cost, a rate, where the eye should catch the change without the figure jumping."
  ],
  whenNotToUse: [
    "A cost or token count that counts up from a start value as text: use [Number Ticker](/docs/number-ticker).",
    "A trend of the number over time: use [Chart](/docs/chart)."
  ]
};

export default meta;
