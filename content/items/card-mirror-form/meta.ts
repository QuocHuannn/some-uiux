import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "card-mirror-form",
  title: "Card Mirror Form",
  description:
    "A card payment form with a drawn card beside it that copies what you type as you type it. Digits drop into their printed places and regroup for the brand, the card stock and ink change with the brand, four corner marks glide to the printed field you are filling, and the card turns over while you enter a three-digit code. Submit runs your async payment with paying, paid and refused states.",
  section: "Components",
  category: "Forms",
  usedFor: ["Checkouts where watching the card fill in is part of the experience", "Saving a card to an account or a wallet", "Product demos of a payment flow"],
  examples: [{ title: "Card Mirror Form", controls: ["Type a sample", "16 digits", "15 digits", "Refused", "Clear", "Mask number"], registry: ["card-mirror-form", "button"] }],
  registry: ["card-mirror-form"],
  props: [
    {
      rows: [
        { name: "title", type: "string", default: "\"Card details\"", description: "The heading over the fields. An empty string leaves it out and names the form \"Card payment\"." },
        { name: "issuer", type: "string", default: "\"Debit\"", description: "The bank or product name printed on both faces. Use your own." },
        { name: "submitLabel / pendingLabel / successLabel", type: "string", default: "\"Pay\" / \"Paying\" / \"Paid\"", description: "Button text for each state. Put the amount in submitLabel. Once paid, the announcement also names the brand and the final four digits." },
        { name: "namePlaceholder", type: "string", default: "\"Full name\"", description: "Shown on the card in place of a name while the name field is empty." },
        { name: "defaultValue", type: "Partial<CardInputValue>", description: "Starting text: number, expiry (MMYY digits or MM / YY), cvc, name." },
        { name: "onSubmit", type: "(card: CardMirrorSubmit) => void | Promise<unknown>", description: "Gets { number, name, month, year, cvc, brand, last4 } once every field checks out. Return a promise: pending while it runs, paid when it resolves, and a rejection's message shown under the button and announced as an alert." },
        { name: "onBrandChange", type: "(brand: CardBrand) => void", description: "The detected brand changed, from the first digits." },
        { name: "maskNumber", type: "boolean", default: "true", description: "Hides the middle digits on the drawn card behind dots whenever focus is elsewhere; the field still shows them all." },
        { name: "now", type: "number", default: "Date.now()", description: "The time used by the expiry check." },
        { name: "footer", type: "ReactNode", description: "Content under the button, such as a terms line." },
        { name: "ref", type: "Ref<CardMirrorFormHandle>", description: "fill(card) types a sample a character at a time, focus moving field by field (any key or press in the form stops it); reset() clears everything and focuses the number." },
      ],
    },
  ],
  handles: [
    "Fields come from Card Input with the name asked too: spacing by brand with the caret kept in place, autofill tokens, Luhn and expiry checks, and focus that moves on once the number and the expiry are complete",
    "Each typed digit drops into its printed slot while the empty slot's dot fades; when the first digits change the brand, the slots glide to the new grouping (4 6 5 or 4 4 4 4)",
    "The stock fades to the brand's material with a light sweep across it, the ink changes with it so text stays readable on the pale stock, and the brand's letters spring in at the top right",
    "Four corner marks glide around the printed field that matches the focused input; a three-digit code turns the card to its back, a four-digit one is printed on the front and framed there",
    "Pressing a printed field puts the caret in its input without blurring the current one first, so the card does not turn away and back",
    "Submitting with mistakes shows every field's message and focuses the first one; while paying the button keeps focus and ignores presses; a paid form ignores another submit until a field changes",
  ],
  states: [
    { state: "Digit typed", moves: "Drops into its slot with a little give", timing: "260ms" },
    { state: "Brand found or changed", moves: "Slots regroup, stock cross-fades, light sweeps, letters spring in", timing: "410ms, 420ms, 700ms" },
    { state: "Field focused", moves: "Corner marks glide to the printed field", timing: "410ms glide" },
    { state: "Security code focused", moves: "The card turns over (or the front's code is framed for four digits)", timing: "410ms glide" },
    { state: "Paying / paid / refused", moves: "Spinner on the button; then its text changes, or the bank's message shows under it", timing: "none" },
    { state: "Reduced motion", moves: "Everything swaps at once; the faces cross over without turning", timing: "0ms" },
  ],
  worksWith: [
    { slug: "card-input", title: "Card Input", note: "The fields alone, split or in a single row, when the card picture is not wanted." },
    { slug: "holo-card", title: "Holo Card", note: "A collectible member card that leans and turns over on its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The form is named by its heading and holds four labelled inputs with the cc-number, cc-exp, cc-csc and cc-name tokens, letting autofill and password managers complete them. A field's mistake appears after you leave it, or for every field when you submit, linked through aria-describedby.",
        "The card is a picture of the inputs and is aria-hidden; every value on it is in a field. A polite live region reports a detected brand, the paying state, and the payment once it lands, naming the brand and the final four digits. A refusal is a role=\"alert\" line under the button.",
      ],
    },
    {
      title: "Card data",
      paragraphs: [
        "Never send the raw number to your own server. Hand it to your payment provider's tokeniser in onSubmit and return the resulting promise. Use fill only for demos and test mode.",
      ],
    },
  ],
  whenToUse: ["Paying or saving a card when a little theatre helps.", "Demos and onboarding of a payment flow."],
  whenNotToUse: ["Dense checkouts or settings pages: use [Card Input](/docs/card-input).", "Saved cards: list them with a summary row, not this form."],
};

export default meta;
