import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mask-input",
  title: "Mask Input",
  description: "A field that formats as you type: phone, date, time, card number, expiry, postal code, MAC address, currency or your own pattern.",
  section: "Components",
  category: "Forms",
  usedFor: ["Billing details", "Phone numbers in sign-up", "Dates and times in a scheduler", "Device and network settings"],
  examples: [{ title: "Mask Input", controls: [], registry: ["mask-input"] }],
  registry: ["mask-input"],
  props: [
    {
      rows: [
        { name: "mask", type: "\"phone\" | \"date\" | \"time\" | \"creditCard\" | \"cardExpiry\" | \"zipCode\" | \"macAddress\" | \"licensePlate\" | \"currency\" | MaskPattern", description: "A preset or your own { pattern, template?, upper?, validate? }. Pattern tokens: # digit, A letter, * letter or digit, H hex digit; anything else is a separator." },
        { name: "value / defaultValue", type: "string", description: "The formatted text." },
        { name: "onValueChange", type: "(value, { raw, complete, valid }) => void", description: "The formatted text, the typed characters without separators, whether every slot is filled and whether validate accepts it." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "For mask=\"currency\": the symbol, grouping and decimals." },
        { name: "invalid", type: "boolean", description: "Marks it yourself. By default a partial or failing value is marked once the field is left." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "28, 32 or 36px, like Input." },
        { name: "icon", type: "ReactNode", description: "An icon inside the field, on the left." },
        { name: "placeholder", type: "string", description: "Default: the template (\"MM/DD/YYYY\", \"(___) ___-____\")." },
        { name: "...input props", type: "InputHTMLAttributes", description: "id, name, disabled, aria-* and the rest go to the input." }
      ]
    }
  ],
  handles: [
    "Rebuilds the text from the typed characters on every change, so typing, pasting and editing in the middle all end up formatted.",
    "Keeps the caret after the same typed character, and makes Backspace and Delete next to a separator remove the character beyond it.",
    "Shows the rest of the pattern after the text while focused (\"12/0M/YYYY\") and describes the format to screen readers.",
    "Checks card numbers with Luhn, dates with real month lengths and leap years, times up to 23:59 and expiry dates against this month.",
    "Formats currency with the locale's symbol, grouping and decimals while you type.",
    "Sets the numeric or decimal keyboard on phones when the pattern only takes digits."
  ],
  states: [
    { state: "First render", moves: "Nothing. The value paints formatted", timing: "none" },
    { state: "Focus", moves: "The ring appears and the rest of the pattern shows as a ghost", timing: "180ms, ease out" },
    { state: "Typing", moves: "Separators appear as the next character arrives", timing: "none, at once" },
    { state: "Invalid", moves: "After leaving a partial or failing value, the ring turns red", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "The ring still changes colour, with no other motion to remove", timing: "none" }
  ],
  worksWith: [
    { slug: "input", title: "Input", note: "Same look and sizes; use Input for free text." },
    { slug: "otp-input", title: "OTP Input", note: "Alternative: one-time codes go in separate slots." },
    { slug: "date-picker", title: "Date picker", note: "Alternative: a calendar when people pick rather than type a date." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is one native input: the label, hint and error wire up as for any field, and aria-invalid follows the check. The format (\"Format MM/DD/YYYY\") is added to aria-describedby. The ghost and separators are drawn text, so a screen reader reads the value as shown."
      ]
    }
  ],
  whenToUse: ["Values with a fixed shape that people type: phone numbers, dates, card details, codes."],
  whenNotToUse: ["International phone numbers of any length: use a plain [Input](/docs/input) with type=\"tel\".", "Free text."]
};

export default meta;
