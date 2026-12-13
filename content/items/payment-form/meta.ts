import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "payment-form",
  title: "Payment Form",
  description: "The pay step of a checkout: an email for the receipt, a card number that spots the network as you type, expiry and security code, a slot for wallet buttons and a pay button with the total. It covers the processing state and a declined payment with a retry that keeps everything typed.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Checkout pay step", "Add a card", "Upgrade a plan", "One-off purchase"],
  examples: [
    { title: "Payment Form", controls: ["State", "Ready Processing Declined", "Form", "Wallets", "Empty the fields"], registry: ["payment-form"] },
  ],
  registry: ["payment-form"],
  props: [
    {
      rows: [
        { name: "value / onChange", type: "CardDraft / (draft) => void", description: "{ email, number, expiry, cvc, name, postal? }, controlled. The form formats the number and expiry as they are typed." },
        { name: "onSubmit", type: "(draft) => void", description: "Called only with a draft that passed every check. Start the payment there and set status to processing." },
        { name: "status", type: "\"form\" | \"processing\" | \"failed\"", default: "\"form\"", description: "processing disables the fields and spins the button; failed shows the decline with Try again." },
        { name: "error", type: "{ code?, message? } | null", description: "The decline. Common codes (card_declined, insufficient_funds, expired_card, incorrect_cvc, incorrect_number, processing_error, authentication_required) get their own wording; message overrides it." },
        { name: "amount / payLabel", type: "string", default: "— / \"Pay {amount}\"", description: "The total as it reads on the button, or your own label." },
        { name: "wallets", type: "ReactNode", description: "Buttons above the card fields with an \"or pay with card\" rule under them; two per row from 448px." },
        { name: "askEmail / askPostal", type: "boolean", default: "true / false", description: "Ask for the receipt email, and for a postal code." },
        { name: "footnote / title / surface", type: "ReactNode | null / ReactNode | null / boolean", description: "The line under the button, the heading, and whether it draws its own card." },
        { name: "now", type: "number", default: "Date.now()", description: "The time used for the expiry check. Pass a fixed instant in tests, demos and server-rendered previews so every render checks against the same month." },
      ],
    },
  ],
  handles: [
    "Groups the card number the way its network does while it is typed, and shows the network as a neutral text glyph rather than a logo.",
    "Checks the number (length and Luhn), the expiry against the current month and the security code length for that network, in plain words.",
    "Shows a field's error once it was left or the form was sent, and moves focus to the first field that needs a fix.",
    "Disables the fields and spins the button while the payment runs, so a second press does nothing.",
    "Shows a decline above the button with Try again, keeps every field, focuses the field the bank pointed at, and offers another card when that is the way out.",
    "Takes wallet or saved-method buttons in a slot above the card fields.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves", timing: "none" },
    { state: "Processing", moves: "The button spins, the fields dim", timing: "until the payment settles" },
    { state: "Declined", moves: "The reason appears above the button with Try again", timing: "none" },
    { state: "Reduced motion", moves: "The spinner stays, nothing else moves", timing: "none" },
  ],
  worksWith: [
    { slug: "card-input", title: "Card Input", note: "The number, expiry and code fields; use it alone in your own form." },
    { slug: "receipt-card", title: "Receipt Card", note: "The bill to show once the payment goes through." },
    { slug: "input", title: "Input", note: "Every other field is an Input in a Field." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every field has a label and the autocomplete value browsers and password managers expect (email, cc-number, cc-exp, cc-csc, cc-name, postal-code).",
        "Errors are tied to their field with aria-describedby and aria-invalid; sending a form with mistakes focuses the first one.",
        "The decline is an alert, and a decline about a field (a wrong security code) focuses that field. While processing, the form is aria-busy.",
      ],
    },
    {
      title: "Card data",
      paragraphs: ["The form only collects and checks. Hand the draft to your payment provider's tokeniser in onSubmit and never store the raw number on your server."],
    },
  ],
  whenToUse: [
    "Collecting a card with network detection and checks before it goes to your provider.",
    "Adding or replacing a card in billing, with declines explained in words.",
  ],
  whenNotToUse: [
    "Only the number, expiry and code inside your own form: use [Card Input](/docs/card-input).",
    "Showing the card already on file.",
  ],
};

export default meta;
