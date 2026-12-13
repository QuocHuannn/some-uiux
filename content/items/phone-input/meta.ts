import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "phone-input",
  title: "Phone Input",
  description: "A phone number with its country: a searchable list with flags and calling codes, formatting per country as you type, and a pasted +44… number that picks its own country. The value is E.164.",
  section: "Components",
  category: "Forms",
  usedFor: ["A mobile number for sign-in codes or two-step verification", "Contact details on a profile or a lead", "A hotline or escalation number for a team", "Numbers an AI voice agent should call"],
  examples: [{ title: "Phone Input", controls: [], registry: ["phone-input"] }],
  registry: ["phone-input"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string, (value, info) => void", default: "\"\"", description: "E.164 (\"+84912345678\"), \"\" when empty. info carries country, the national digits and complete." },
        { name: "country / defaultCountry / onCountryChange", type: "string", default: "from the value, else \"US\"", description: "ISO code of the selected region. Changes when you pick one or type a calling code." },
        { name: "countries", type: "string[]", description: "Limit the list to these ISO codes." },
        { name: "preferredCountries", type: "string[]", description: "Listed first under Suggested." },
        { name: "flags", type: "boolean", default: "true", description: "Flag emoji in the button and the list; false shows the ISO code instead." },
        { name: "locale", type: "string", default: "\"en\"", description: "Language of the country names (Intl.DisplayNames)." },
        { name: "placeholder", type: "string", default: "the country's pattern", description: "Without it the field shows the pattern with sample digits, e.g. (123) 456-7890." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "28, 32 or 36px, the same scale as Input." },
        { name: "disabled / readOnly / invalid", type: "boolean", default: "false", description: "Dimmed; a number you can select but not change, with the list closed; red ring." },
        { name: "id / name / autoComplete", type: "string", default: "autoComplete \"tel-national\"", description: "id of the tel field for a label; name submits the E.164 value through a hidden input." },
        { name: "aria-label / aria-labelledby / aria-describedby", type: "string", description: "Forwarded to the tel field." }
      ]
    }
  ],
  handles: [
    "Formats the national number in the country's pattern as you type, e.g. (415) 555-0132 or 912 345 678; regions without a pattern group digits in threes, and digits past the pattern are kept.",
    "Keeps the caret after the same digit while separators appear, and Backspace or Delete next to a separator removes the digit beyond it.",
    "Shows a typed trunk prefix (0912…, 1 415…) while you type and leaves it out of the value; leaving the field drops it from view.",
    "Reads a number that starts with + or 00 as international: the country follows the calling code (the longest one wins, a shared one such as +1 or +44 keeps the selected region), the change is announced, and the field returns to the national form on blur.",
    "Pasting a whole number replaces the field, so \"+44 20 7946 0958\" or \"(415) 555-0132\" both land cleanly.",
    "The country list searches names without accents, ISO codes and calling codes (\"84\", \"+84\"), opens on the selected country, and Enter picks and returns focus to the number.",
    "A +number for a region outside countries, or an unknown code, is kept as typed on blur and flagged with the reason (\"+1 (United States) is not one of the countries here\") instead of being cleared.",
    "Escape closes the list and returns to the country button; Tab closes it and moves on; Alt+Arrow Down opens it from the number."
  ],
  states: [
    { state: "Empty", moves: "The placeholder shows the pattern with sample digits", timing: "none" },
    { state: "Typing", moves: "Separators appear as digits fill the pattern; the caret stays put", timing: "none" },
    { state: "List open", moves: "The list fades in under the field, the country highlighted", timing: "120ms, ease out" },
    { state: "Country detected", moves: "The button's flag and code change; the change is announced", timing: "none" },
    { state: "Disabled / read-only", moves: "Dimmed / the list does not open and the chevron hides", timing: "none" },
    { state: "Reduced motion", moves: "The list appears without the fade", timing: "none" }
  ],
  worksWith: [
    { slug: "mask-input", title: "Mask Input", note: "Alternative: one fixed phone pattern with no country." },
    { slug: "otp-input", title: "OTP Input", note: "Next step: the code sent to the number." },
    { slug: "input", title: "Input", note: "Shares the field look and sizes." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The country button is named \"Country: <name> +<code>\" and opens a dialog (aria-haspopup=\"dialog\") named \"Choose a country\": a search field that is a combobox with aria-activedescendant over a listbox of countries, so focus stays in the search while the arrow keys move. The tel field takes the label, hint and invalid state. When a typed calling code changes the country, a polite live region says so. A number whose calling code is outside `countries` (or is no calling code) keeps its text, turns the field invalid and gives the reason beside it, tied with aria-describedby and announced."
      ]
    },
    {
      title: "Formatting, not validation",
      paragraphs: [
        "Patterns cover about fifty common regions and the calling codes cover 240. complete only says the digits fill the pattern. Check numbers that must be real (for SMS) on the server with a full numbering-plan library."
      ]
    }
  ],
  whenToUse: ["Any phone number people from more than one country type."],
  whenNotToUse: ["One country and one format: a [Mask Input](/docs/mask-input) is lighter.", "A short code or an extension on its own: use an [Input](/docs/input)."]
};

export default meta;
