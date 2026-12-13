import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "checkout",
  title: "Checkout",
  description: "A SaaS checkout in one card: the order summary (plan, monthly or yearly, seats, a discount code, tax and the total due today) beside a checked card form. On a phone the summary folds behind a bar with the total. Paying turns the card into a confirmation that lists what the plan unlocked.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Subscribe page of a SaaS or AI product", "Upgrade from a free plan to a paid one", "Buying seats for a team", "Hosted checkout behind a pricing page"],
  examples: [
    {
      title: "Checkout",
      controls: ["Payment", "Succeeds Declined", "Demo", "Start over"],
      registry: ["checkout"],
    },
  ],
  registry: ["checkout"],
  props: [
    {
      rows: [
        {
          name: "plans",
          type: "CheckoutPlan[]",
          description: "id, name, description?, price { month, year } in cents, perSeat? (default true), minSeats?, maxSeats?, features. Two or more show as a plan picker; features are what the confirmation says was unlocked.",
        },
        { name: "defaultPlanId / defaultInterval / defaultSeats", type: "string / \"month\" | \"year\" / number", default: "first plan, \"month\", 1", description: "Where the order starts. Seats are clamped to the plan's range." },
        { name: "seller", type: "{ name: string; mark?: string }", description: "Who is selling, shown with a two-letter monogram at the top." },
        { name: "startsAt", type: "string (ISO date)", description: "Today. The renewal date and the expiry check use it, so server and browser print the same text." },
        {
          name: "tax",
          type: "CheckoutTax | (country: string) => CheckoutTax | null",
          description: "{ rate, label }. A function picks the rate from the country in the form; until one is picked the tax line says so.",
        },
        { name: "countries / defaultCountry / defaultEmail", type: "{ value, label }[] / string / string", description: "The country list (nine common ones by default) and prefilled values." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "Formatting of every amount." },
        {
          name: "onApplyDiscount",
          type: "(code: string) => Promise<CheckoutDiscount | { error: string }>",
          description: "Checks a code (upper-cased). A discount has code, label?, percentOff? or amountOff?, and charges? (how many charges it covers; omit for all). Without this prop there is no code field.",
        },
        {
          name: "onPay",
          type: "(order: CheckoutOrder) => Promise<{ ok: true; receiptEmail? } | { ok: false; error }>",
          description: "Pay pressed on a valid form, with the plan, interval, seats, discount, totals, contact and the card's last four digits. Return { ok: false, error } or reject to keep the form and show the error.",
        },
        { name: "back", type: "{ href: string; label: string }", description: "A back arrow to where the buyer came from." },
        { name: "successAction", type: "{ label; href?; onClick? }", description: "The main button of the confirmation, e.g. Open workspace." },
        { name: "footnote", type: "ReactNode", description: "Under the pay button, beside the lock. Default: where card details go." },
        { name: "Helpers", type: "functions", description: "totalsOf, renewalText, yearlySaving, discountLabel, addInterval, money and paymentErrors are exported so your server can price the same order." },
      ],
    },
  ],
  handles: [
    "Prices the order as you change it: plan, Monthly or Yearly (with the saving on the yearly option), a seat stepper, a discount line, tax by country and the total due today.",
    "Folds the summary on a phone behind a bar that shows the total; the bar opens and closes it and says which way it goes.",
    "Takes a discount code behind an Add a discount code button: Enter or Apply checks it, a wrong or expired code shows why under the field, and an applied code shows its terms with a remove button.",
    "Checks the card form on Pay: email, card number (formatted, with a checksum), expiry against today, security code, name, country and postal code. Focus goes to the first field to fix.",
    "Says under the pay button what today costs and what renews when, including the price once a limited discount runs out.",
    "Pays through your callback: the button spins and the form locks, a failure shows above the button with the form kept, a success turns the card into a confirmation with the unlocked features and your next step.",
  ],
  states: [
    { state: "Checking a code", moves: "Apply spins; the result replaces the field or shows an error under it", timing: "none" },
    { state: "Paying", moves: "The pay button spins and reads Confirming payment, the fields are disabled and the line under it says to keep the page open", timing: "none" },
    { state: "Payment failed", moves: "A red alert above the pay button with the reason; nothing else changes", timing: "none" },
    { state: "Paid", moves: "The check pops in and the unlocked features rise one after another", timing: "280ms ease out, 50ms apart" },
    { state: "Reduced motion", moves: "The confirmation appears complete, without the pop or the rise", timing: "none" },
  ],
  worksWith: [
    { slug: "pricing-plans", title: "Pricing Plans", note: "The plan grid that links to this checkout." },
    { slug: "upgrade-gate", title: "Upgrade Gate", note: "The paywall moment inside the product; its upgrade can open this checkout." },
    { slug: "template-billing", title: "Billing", note: "Where the plan lives after purchase: change, cancel, invoices." },
    { slug: "mask-input", title: "Mask input", note: "The card number and expiry fields." },
  ],
  notes: [
    {
      title: "Card data",
      paragraphs: [
        "The card fields here are plain inputs so the block runs anywhere. In production, put your payment provider's hosted card element where the card number, expiry and security code are, so card data never touches your servers; onPay only gets the last four digits.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The summary and the form are one labelled region; the phone summary bar is a disclosure button with aria-expanded and aria-controls. Errors are tied to their fields with aria-describedby and aria-invalid, and focus moves to the first one. A short polite live line reads the total due today once the order stops changing (and \"Confirming your payment\" while paying), the failure alert is announced, and focus moves to the confirmation heading after paying.",
      ],
    },
  ],
  whenToUse: [
    "A product that sells its own subscription and wants the order and the payment on one screen.",
    "An upgrade path from inside the app, where the plan and seats are mostly decided and the buyer just confirms.",
  ],
  whenNotToUse: [
    "Changing an existing plan with proration: use the Change plan dialog in [Billing](/docs/template-billing).",
    "Buying prepaid credits: use [Credits Wallet](/docs/credits-wallet).",
  ],
};

export default meta;
