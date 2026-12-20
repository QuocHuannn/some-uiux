import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "address-input",
  title: "Address Input",
  description:
    "Postal address fields that rearrange for the chosen country. Germany puts the postcode before the city, Japan starts with it, Brazil asks for the neighbourhood; each field carries the local name (ZIP code, PIN code, CEP, Prefecture), its own required mark and a postal-code check that tidies what was typed on blur. Eleven countries have a saved format; any other country gets generic fields and a line saying so, rather than a guessed format. Autofill, form submit and reset work as with plain inputs.",
  section: "Components",
  category: "Forms",
  usedFor: ["Shipping and billing addresses at checkout", "Company and invoice addresses in account settings", "Delivery details in sign-up and onboarding forms"],
  examples: [
    { title: "Address Input", controls: [], registry: ["address-input", "button"] },
    { title: "Billing in more countries", controls: [], registry: ["address-input"] },
  ],
  registry: ["address-input"],
  props: [
    {
      title: "AddressInput",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "Address", description: "{ country, line1, line2, district, city, region, postalCode }. Fields the country does not use are always empty." },
        { name: "defaultCountry", type: "string", default: "\"US\"", description: "ISO code used when defaultValue has no country." },
        { name: "countries", type: "readonly string[]", description: "ISO codes in the country select, sorted by name. Default: the eleven with a saved format. Codes without one get the generic fields and a note." },
        { name: "layouts", type: "AddressLayouts", description: "Add a country or override one: rows, required fields, labels, placeholders, a postal pattern with its tidy rule and keyboard, and a label formatter." },
        { name: "locale", type: "string", default: "\"en\"", description: "Language of country names." },
        { name: "section", type: "\"shipping\" | \"billing\"", description: "Adds the section to each autocomplete token so autofill keeps the two addresses apart." },
        { name: "name", type: "string", description: "Prefix for form names: name=\"delivery\" submits delivery.country, delivery.line1 and so on." },
        { name: "countryLabel / disabled", type: "string / boolean", default: "\"Country or region\"", description: "Label of the country select; disable every field." },
        { name: "announce", type: "boolean", default: "true", description: "After the user changes the country, a polite status lists the fields now shown. Turn off when many instances share a page." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "formatAddress(address, { locale, withCountry, layouts })", type: "string[]", description: "The address as label lines in the country's order, the country name in capitals last." },
        { name: "tidyPostalCode / postalCodeProblem", type: "string / string | null", description: "The code in its national form, and a sentence when it does not fit." },
        { name: "missingFields / isAddressComplete", type: "AddressField[] / boolean", description: "Required fields still blank, and whether the address can be saved." },
        { name: "changeCountry / layoutFor / hasLayout / ADDRESS_LAYOUTS", type: "functions / data", description: "Switch country keeping shared fields, read a layout, and the saved formats." },
      ],
    },
  ],
  handles: [
    "Saved formats for the United States, Canada, the United Kingdom, Australia, Germany, France, the Netherlands, Japan, India, Brazil and Vietnam: field order, local names, required fields and the postal pattern.",
    "Postal codes tidied on blur: sw1a1aa becomes SW1A 1AA, 3511lx becomes 3511 LX, 0600042 becomes 060-0042, 40015970 becomes 40015-970; a numeric keyboard on phones where codes are digits.",
    "A wrong postal code says what it should look like after the field is left, and also blocks a native form submit.",
    "Missing required fields show a message once a submit finds them (the form's invalid event), and the message clears as soon as they are filled.",
    "Changing the country keeps the fields both countries use and empties the rest, so nothing hidden is submitted.",
    "Form reset restores the starting address; fields sit side by side only when the component's own width allows, so it fits a narrow sidebar as well as a page.",
  ],
  states: [
    { state: "Saved format", moves: "The country's fields in its order, with local names", timing: "none" },
    { state: "Generic", moves: "Street, city, region and postal code, with a note under the country", timing: "none" },
    { state: "Invalid", moves: "Red ring and a sentence under the field", timing: "none" },
    { state: "Disabled", moves: "Every field dimmed and unfocusable", timing: "none" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "The same label, hint and error look as the rest of the form." },
    { slug: "phone-input", title: "Phone Input", note: "Often next to it at checkout." },
    { slug: "checkout", title: "Checkout", note: "A full checkout block it can drop into." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A group named by aria-label or aria-labelledby. Every field has a visible label, a required mark or “Optional”, and its error tied with aria-describedby and aria-invalid. The note for countries without a saved format describes the country select.",
        "Changing the country from outside while focus is in a field that goes away moves focus to the country select.",
      ],
    },
    {
      title: "Limits",
      paragraphs: [
        "The state, province and prefecture fields are free text, and the postal checks are about shape, not existence. Verify addresses on the server when delivery depends on it.",
      ],
    },
  ],
  whenToUse: ["Any form that collects a postal address from people in more than one country."],
  whenNotToUse: ["A single field for a city or a rough location: a [Combobox](/docs/combobox) with search is lighter.", "One country only, with a fixed form: plain [Input](/docs/input) fields in that country's order are simpler."],
};

export default meta;
