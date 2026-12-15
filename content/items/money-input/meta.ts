import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "money-input",
  title: "Money Input",
  description: "A large field for an amount of money. Digits group as you type without moving the caret, the missing cents wait as faint ghosts so the amount never jumps when it settles, long amounts scale down to fit, and quick-add chips and arrow keys roll the digits. The value is in minor units.",
  section: "Components",
  category: "Forms",
  usedFor: ["Budgets and spend limits", "Payouts, refunds and transfers", "Prices in a pricing editor", "Tips and top-ups with quick amounts"],
  examples: [
    { title: "Money Input", controls: ["State", "Default Read only Disabled"], registry: ["money-input"] },
    { title: "Currencies and locales", controls: ["Locale", "en-US de-DE fr-FR ja-JP"], registry: ["money-input"] },
  ],
  registry: ["money-input"],
  props: [
    {
      rows: [
        { name: "label / hideLabel", type: "string / boolean", description: "The field's name; hideLabel keeps it for screen readers only. Required." },
        { name: "value / defaultValue", type: "number | null", default: "null", description: "The amount in minor units: 1250 is $12.50, 1250 is ¥1,250. null is empty." },
        { name: "onValueChange", type: "(value, { currency, major, formatted }) => void", description: "Every change, with the amount in major units and as currency text." },
        { name: "currency / defaultCurrency / onCurrencyChange", type: "string", default: '"USD"', description: "ISO 4217 code. Switching keeps the major amount and drops digits the new currency has no room for." },
        { name: "currencies", type: "string[]", default: "8 common codes", description: "Codes in the menu, with type-ahead by code or name. One code shows it as text and hides the menu." },
        { name: "min / max", type: "number", description: "In minor units. Typing past max is refused with a nudge; below min shows a message when the field is left. Both print the range under the field." },
        { name: "quickAdd", type: "number[]", default: "[10, 50, 100]", description: "Chips that add whole amounts. [] hides them." },
        { name: "step", type: "number", default: "one major unit", description: "Up and Down move by this; Shift and PageUp/PageDown ten times as far." },
        { name: "locale", type: "string", default: '"en-US"', description: "Group and decimal marks and the symbol's side. Fixed by default so the server and the browser print the same text." },
        { name: "description / error", type: "string", description: "A line under the field; error replaces it (and the built-in range message) and marks the field invalid." },
        { name: "disabled / readOnly", type: "boolean", description: "No input at all, or an amount that can be read and copied but not changed." },
        { name: "name", type: "string", description: "A hidden input that submits the amount in minor units." },
      ],
    },
  ],
  handles: [
    "Grouping while typing without moving the caret; Backspace over a group mark deletes the digit before it",
    "Ghost cents: 12 shows as 12.00 with the .00 faint, so leaving the field only changes their colour",
    "Pasted amounts in any common shape: $1,234.56, 1.234,56 €, 1 234,5, 1234",
    "Full-width digits from a CJK keyboard, and IME composition",
    "More fraction digits than the currency has (a third cent, any cent of yen): refused with the caret kept in place",
    "Typing past max: refused, the amount kicks toward the limit and the range flashes",
    "Amounts too long for the box: scale down to fit, never scroll",
    "Currencies with no minor units, and with the symbol after the amount (12 €)",
    "Up to 12 integer digits, inside the exact range of a JavaScript number",
  ],
  states: [
    { state: "Focus", moves: "The soft ring of Input around the whole field", timing: "180ms, ease out" },
    { state: "Typing", moves: "Digits land at once, so the caret is never behind", timing: "none" },
    { state: "Chip or arrow key", moves: "Only the changed digits roll, up for more and down for less, one place after another from the right", timing: "420ms, ease out, 40ms carry" },
    { state: "Over the limit", moves: "A sideways kick toward the limit; the range turns amber for a moment", timing: "spring, 1.4s flash" },
    { state: "Long amount", moves: "The number glides down to a smaller scale", timing: "glide spring" },
    { state: "Currency switch", moves: "The symbol rises into place; the menu fades in under its button", timing: "180ms / 120ms, ease out" },
    { state: "Message", moves: "The line folds open and the text rises 4px", timing: "glide" },
    { state: "Reduced motion", moves: "Digits, scale and messages change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "number-field", title: "Number Field", note: "For quantities and other numbers in a regular form row." },
    { slug: "segmented-control", title: "Segmented control", note: "A billing period or a payout schedule next to the amount." },
    { slug: "button", title: "Button", note: "The action that spends or sends the amount." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The amount is a spinbutton: Up and Down step by one major unit, Shift or PageUp/PageDown by ten. Enter settles the cents. The currency button opens its menu with Enter, Space or an arrow; in the menu, arrows, Home, End and type-ahead move, Enter or Space picks, Escape closes and returns to the button.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "aria-valuetext reads the full currency text (\"$250.00\") and the range, description and error are tied to the field with aria-describedby. Steps, chips, refusals and currency switches are announced in a polite live region; typing is not, so screen readers do not talk over the keys.",
        "The digits you see are a drawing under a transparent input, so the caret, selection, copy and paste stay native.",
      ],
    },
  ],
  whenToUse: ["One amount of money that is the point of the screen or the form: a budget, a payout, a price."],
  whenNotToUse: [
    "Several prices in a table or a dense form: use [Number Field](/docs/number-field) with a currency format.",
    "A plain number with no currency: use [Number Field](/docs/number-field).",
  ],
};

export default meta;
