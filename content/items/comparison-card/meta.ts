import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "comparison-card",
  title: "Comparison Card",
  description: "Two to four options an agent compares in its reply, side by side in a real table: features as rows, a check or a dash for yes and no, the recommended option tinted and labelled with the reason under the table, and a Choose button per option that sends the pick and leaves the table with the choice marked.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Plans, vendors or tools an agent weighed up", "Two approaches to a technical decision", "Products a shopping agent narrowed down", "A record of what was chosen in a past turn"],
  examples: [
    { title: "Comparison Card", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["comparison-card"] },
    { title: "Two options, chosen", controls: [], registry: ["comparison-card"] },
  ],
  registry: ["comparison-card"],
  props: [
    {
      rows: [
        { name: "optionsrequired", type: "ComparisonOption[]", default: "required", description: "{ id, name, headline?, disabled? }. One column each; two to four read best." },
        { name: "rowsrequired", type: "ComparisonRow[]", default: "required", description: "{ id, label, values: { [optionId]: string | boolean | null } }. true draws a check, false or null a dash (read as Yes and No), text is shown as is." },
        { name: "recommendedId / reason", type: "string / ReactNode", description: "Tints and labels the recommended column, gives it the primary button, and puts \"Why <name>\" with the reason under the table." },
        { name: "title / description", type: "ReactNode", description: "Heading and table caption." },
        { name: "value / defaultValue", type: "string", description: "The chosen option id. With `submitted`, renders the receipt of a past turn." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The pick was sent: the chosen column is tinted and marked Chosen, the buttons are gone." },
        { name: "onSubmit", type: "(id: string) => void | Promise<unknown>", description: "Choose sends at once. A promise keeps that button busy and the others off; a rejection keeps the card open with the reason." },
        { name: "chooseLabel / submittedLabel", type: "string", default: '"Choose" / "Chose"', description: "The buttons (named \"Choose Team\" for screen readers) and the receipt line." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Read only, without buttons." },
      ],
    },
  ],
  handles: [
    "Lays the comparison out as a real table with column and row headers, so a screen reader reads each value with its option and feature.",
    "Writes yes and no as a check and a dash with Yes and No for screen readers, never colour alone.",
    "Scrolls sideways inside the card on a narrow screen with the feature names pinned, instead of squeezing the columns.",
    "Sends a pick at once from its column, keeps that button busy and the others off, and keeps the card open with the reason when it fails.",
    "Ends with the chosen column marked Chosen and a receipt line, read once by a polite live region.",
  ],
  states: [
    { state: "Choose", moves: "That button shows a spinner, the others turn off", timing: "Until the promise settles" },
    { state: "Chosen", moves: "The tint moves to the chosen column, the buttons go", timing: "Instant" },
    { state: "Reduced motion", moves: "Nothing moves", timing: "0ms" },
  ],
  worksWith: [
    { slug: "recommendation-card", title: "Recommendation Card", note: "One recommendation with alternatives, when a table is too much." },
    { slug: "item-carousel", title: "Item Carousel", note: "Many results with pictures, to browse rather than compare." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent narrowed a decision to two to four options and the differences fit in a few rows.",
    "The person should see why one option is recommended and still be free to pick another.",
  ],
  whenNotToUse: [
    "One clear answer with a couple of fallbacks: use [Recommendation Card](/docs/recommendation-card).",
    "A long list of results with pictures: use [Item Carousel](/docs/item-carousel).",
    "A full pricing page: use [Pricing](/docs/pricing-plans).",
  ],
};

export default meta;
