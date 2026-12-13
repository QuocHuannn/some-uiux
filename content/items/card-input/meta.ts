import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "card-input",
  title: "Card Input",
  description: "Number, expiry and security code in one field set. The number is spaced the way its brand prints it while you type, without the caret jumping; the brand appears as plain letters, and each field explains its own mistake. Lay it out as labelled fields, or as a single row where expiry and code slide in once the number is valid.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Update the card in billing settings",
    "The card step of a checkout",
    "A free trial that needs a card",
    "Pay one invoice"
  ],
  examples: [
    { title: "Card Input", controls: ["Layout", "Size", "Name on card", "Disabled"], registry: ["card-input"] },
    { title: "Inline", controls: [], registry: ["card-input"] },
    { title: "Errors", controls: [], registry: ["card-input"] },
    { title: "American Express", controls: [], registry: ["card-input"] },
    { title: "Disabled", controls: [], registry: ["card-input"] }
  ],
  registry: ["card-input"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "{ number, expiry, cvc, name? }", description: "What each field shows, already formatted (\"4242 4242 4242 4242\", \"08 / 29\"). Pass value to control it, defaultValue to let it hold its own state." },
        { name: "onChange", type: "(value, details) => void", description: "Runs on every keystroke. details carries brand, digits, last4, expiry ({ month, year } or null), complete and errors." },
        { name: "onComplete", type: "(details) => void", description: "Runs once, on the edit that makes the whole card valid." },
        { name: "onFieldBlur", type: "(field) => void", description: "A field (number, expiry, cvc or name) lost focus." },
        { name: "layout", type: "\"split\" | \"inline\"", default: "\"split\"", description: "split: a labelled field each, number on top. inline: one row; expiry and code appear after a valid number." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "Field height of 28, 32 or 36px, matching Input." },
        { name: "askName", type: "boolean", default: "false", description: "Adds a Name on card field (autocomplete cc-name)." },
        { name: "errors", type: "Partial<Record<field, string>>", description: "Messages you supply, such as a decline from your provider. They show right away, in place of the field's own check." },
        { name: "showErrors", type: "boolean", default: "false", description: "Shows every current problem at once, e.g. after a submit. Otherwise a field reports when you leave it." },
        { name: "autoAdvance", type: "boolean", default: "true", description: "Jumps to the expiry once the number is complete, then to the code." },
        { name: "label / labels", type: "ReactNode | null / Partial<Record<field, ReactNode>>", default: "\"Card\"", description: "The row label in inline (the group name in split; null hides it), and your own words for each field label." },
        { name: "disabled", type: "boolean", default: "false", description: "Turns every field off." },
        { name: "now", type: "number", default: "Date.now()", description: "The clock the expiry is checked against." },
        { name: "ref", type: "{ focus(field?) }", description: "Focuses a field, or the first one with a problem; opens the inline fold if it is closed." },
        { name: "Accessibility", type: "-", description: "Each field carries the cc-number, cc-exp, cc-csc or cc-name autocomplete, a numeric keypad on phones, and its error through aria-invalid and aria-describedby. The brand is spoken in the number's description; folded inline fields are inert until they show." }
      ]
    }
  ],
  handles: [
    "Groups the number for its brand as it is typed or pasted (4-4-4-4, Amex 4-6-5, Diners 4-6-4) and keeps the caret beside the digit you just typed; Backspace skips over the spaces.",
    "Names the brand from the first digits as a neutral text badge (never a logo) and sizes the security code to match.",
    "Checks length and Luhn for the number, the month for the expiry and the digit count for the code, and says what to fix under the field.",
    "Writes the expiry as MM / YY while you type and understands an autofilled 12/2027.",
    "Moves on by itself when the number and then the expiry are done.",
    "Reports the parsed card on every change and calls onComplete once everything is valid."
  ],
  states: [
    { state: "First render", moves: "Nothing; a prefilled card shows with all its fields", timing: "none" },
    { state: "Brand detected", moves: "The badge switches to the brand's letters", timing: "instant" },
    { state: "Inline, valid number", moves: "Expiry and code open from the right, sliding 6px as they fade in", timing: "180ms ease out" },
    { state: "Inline, number cleared", moves: "They fold away again while empty", timing: "120ms ease out" },
    { state: "Leave a field with a problem", moves: "The message appears and the ring turns red", timing: "instant" },
    { state: "Reduced motion", moves: "Fields show and hide without movement", timing: "0ms" }
  ],
  worksWith: [
    { slug: "input", title: "Input", note: "Shares its sizes, focus ring and field labels." },
    { slug: "payment-form", title: "Payment Form", note: "A full pay step built around these fields." }
  ],
  notes: [],
  whenToUse: [
    "Adding or replacing a card in billing settings, inside your own form and Save button.",
    "The card step of a checkout or a trial sign-up, as one row or as labelled fields."
  ],
  whenNotToUse: [
    "A complete pay step with email, wallets and the pay button: use [Payment Form](/docs/payment-form).",
    "Showing a card that is already saved: render its brand and last four as text."
  ]
};

export default meta;
