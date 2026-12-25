import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "product-configurator",
  title: "Product Configurator",
  description: "Choose the colour, size, material, extras and engraving of a product while the picture, the price and the day it is ready follow. A combination that does not exist can still be pressed: it says why and offers the nearest one that does. A short code brings a choice back on any device.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Furniture made to order", "Bikes, bags and other things with many options", "Gifts with a name on them"],
  examples: [
    { title: "Product Configurator", controls: [], registry: ["product-configurator"] },
    { title: "A cup with initials", controls: [], registry: ["product-configurator"] }
  ],
  registry: ["product-configurator"],
  props: [
    {
      title: "ProductConfigurator",
      rows: [
        { name: "name / description", type: "string / ReactNode", default: "required / -", description: "What the product is called; a line under it." },
        { name: "groups", type: "ConfigGroup[]", default: "required", description: "What can be chosen, in order: one option, any number of extras, or words." },
        { name: "rules", type: "ConfigRule[]", default: "[]", description: "{ not, because }: the options that do not go together and one sentence that says why." },
        { name: "layers", type: "ConfigLayer[]", default: "required", description: "The picture, drawn from sheets that lie over each other. Each has a transparent image (src) or your own drawing (render, which gets the choice), and a when that tells which options show it." },
        { name: "basePrice / baseDays", type: "number / number", default: "required / 2", description: "The price before any option, in minor units; working days until it is ready when no option takes longer." },
        { name: "value / defaultValue", type: "ConfigChoice", default: "- / the first options", description: "{ top: \"oak\", extras: [\"drawer\"], plate: \"Ada\" }. It may be a part of a choice, and what does not go together is put right. A late defaultValue is taken up as long as nothing was changed." },
        { name: "onChange", type: "(result) => void", description: "{ choice, price, lines, days, code } after every change." },
        { name: "onAdd", type: "(result) => void | Promise", description: "Puts it in the cart. The button waits for a promise and says when it failed. Left out, there is no button." },
        { name: "addLabel / addedLabel", type: "string / string", default: "\"Add to cart\" / \"In the cart\"", description: "The words on the button before and after." },
        { name: "currency / locale", type: "string / string", default: "\"EUR\" / \"en-GB\"", description: "ISO 4217 code and how amounts and dates are written." },
        { name: "now", type: "Date | number", default: "the clock, after mount", description: "Pins today for the day it is ready." },
        { name: "ratio / className", type: "string / string", default: "\"4 / 3\" / -", description: "Shape of the picture. Classes for the outer element." }
      ]
    },
    {
      title: "Groups and options",
      rows: [
        { name: "id, label, hint", type: "string", description: "Of a group. The hint stands under its name." },
        { name: "kind", type: "\"one\" | \"many\" | \"text\"", default: "\"one\"", description: "One of the options, extras, or words. A text group has maxLength, allow (a pattern for one sign), placeholder, add and days." },
        { name: "options", type: "ConfigOption[]", description: "id, label, description, add (minor units, may be negative), days, swatch and soldOut, a sentence such as \"Back in March\"." },
        { name: "How they look", type: "automatic", description: "All options with a swatch: colours. Any with a description, and extras: rows. Otherwise chips." }
      ]
    },
    {
      title: "Helpers in product-configurator-utils.ts",
      rows: [
        { name: "encodeChoice / decodeChoice", type: "(groups, choice) => string / (groups, code) => choice | null", description: "The short code. Put it in the address of the page, or read it on the server." },
        { name: "priceOf / linesOf / leadOf", type: "functions", description: "Price, lines and working days of a choice. Work out the price again on the server before you charge it." },
        { name: "nearestChoice / settle / brokenRules", type: "functions", description: "The closest combination that exists; a whole and possible choice from a part of one; the rules a choice breaks." }
      ]
    }
  ],
  handles: [
    "The nearest combination changes as few groups as it can, then stays as close as it can in price. What was just pressed is kept.",
    "A sold out option stays in sight and says when it is back.",
    "Only the words are blocked by the size? The field says so and offers the size that takes them.",
    "The slowest option decides when it is ready, and is named.",
    "A sign that cannot be engraved is named, and the button leads back to the field.",
    "An old code whose option has sold out opens the nearest choice and says what changed. A code of another product is refused.",
    "Change something after adding it and the button is ready to add again.",
    "With an input method the engraving is cut to its length only when the word is settled.",
    "On a wide screen the picture and the price stay in sight. Under a fixed header of your own, set --su-sticky-top to its height."
  ],
  states: [
    { state: "Option picked", moves: "The layers of the picture cross-fade; the price settles in", timing: "280ms / 180ms" },
    { state: "Combination does not exist", moves: "A note under the group with the reason and one button", timing: "at once" },
    { state: "Adding", moves: "The button waits, then shows a check and its new word", timing: "as long as your promise" }
  ],
  worksWith: [
    { slug: "product-gallery", title: "Product Gallery", note: "Photos of the finished product." },
    { slug: "choice-cards", title: "Choice Cards", note: "One set of options on its own, in a form." },
    { slug: "checkout", title: "Checkout", note: "Where the cart goes next." }
  ],
  notes: [
    { title: "Rules", paragraphs: ["A rule names two or more groups and the options in them that do not go together. An asterisk stands for anything: { not: { engraving: \"*\", size: \"s\" }, because: \"…\" }. Two extras that rule each other out belong in a group of their own, where only one can be chosen."] },
    { title: "Codes that last", paragraphs: ["Add new options at the end of their group and new groups at the end of the list, and every code you gave out stays good. Moving or replacing an option makes its codes fail the check, so nobody gets the wrong product. The code holds no price."] },
    { title: "Which one to use", paragraphs: ["For photos with a few variants use the [Product Gallery](/docs/product-gallery). For the price of a service that depends on answers use the [Price Estimate](/docs/price-estimate)."] }
  ],
  whenToUse: ["Some options rule each other out and people should not have to find out by trying.", "The product is made to order."],
  whenNotToUse: ["Two sizes and three colours that all exist: plain [Choice Cards](/docs/choice-cards) do.", "Hundreds of parts: let people start from ready-made sets."]
};

export default meta;
