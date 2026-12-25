import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "wallet-card",
  title: "Wallet Card",
  description:
    "An account split into pots, in one compact card. Tabs switch the pot; its balance rolls digit by digit, a savings pot shows how close it is to its goal, and money on its way is noted under the main pot. Eight weeks of money in and out sit in a two-sided bar chart you scrub with the pointer or the arrow keys. Pay out, Move and Add money open one inline form at a time with a checked amount, and once your ledger confirms, the balances change, the new rows fold into the activity and the button that opened the form takes focus again. Amounts can be hidden with one press.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["A freelancer's or household account with pots", "Savings goals beside an everyday balance", "Quick payouts, transfers between pots and top-ups"],
  examples: [
    { title: "Wallet Card", controls: [], registry: ["wallet-card"] },
    { title: "Your ledger", controls: ["Ledger replies", "Accepted Declined", "onAction"], registry: ["wallet-card", "segmented-control"] },
  ],
  registry: ["wallet-card"],
  props: [
    {
      rows: [
        { name: "pots", type: "WalletPot[]", default: "Everyday, Tax set-aside, New laptop", description: "{ id, name, balance, goal?, weeks }. Amounts are cents. goal turns the line under the balance into progress toward it; weeks is { label, in, out } oldest first, drawn as the chart." },
        { name: "entries", type: "WalletEntry[]", description: "Activity across every pot, newest first: { id, potId, at, title, detail?, amount } with signed cents. Four show per pot until Show more." },
        { name: "currency / locale", type: "string", default: "\"EUR\" / \"en-IE\"", description: "How every amount is written. The locale is fixed so the server and the browser print the same text." },
        { name: "defaultPotId", type: "string", default: "the first pot", description: "The pot shown first." },
        { name: "incoming", type: "string", description: "A note about money on its way, under the first pot's balance. Empty hides it." },
        { name: "payoutAccounts / cards", type: "string[]", description: "The choices in Pay out (where money goes) and Add money (what is charged). Without choices the button is left out; so is Move with one pot." },
        { name: "topUpLimit", type: "number", default: "500000", description: "Most Add money takes at once, in cents. Pay out and Move are capped by the pot's balance." },
        { name: "onAction", type: "(action, signal) => Promise<void>", description: "action is { kind: \"payout\" | \"move\" | \"topup\", potId, amount, to } with amount in cents. Resolve and the card applies it; reject with an Error whose message is a sentence and the form stays open with it. Cancel, Escape or switching forms aborts the signal. Without it the card simulates a short request." },
        { name: "todayLabel", type: "string", default: "\"Today\"", description: "The day written on rows the card adds." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of pots, entries, incoming, payoutAccounts or cards is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "The balance rolls to its new value on every change and every pot switch; Hide amounts masks every figure, including the chart readout and the activity",
    "The chart dims every week but the one you are on; the pointer scrubs it and so does a slider underneath for keys and touch",
    "One form at a time: pressing another action swaps it, pressing the same one closes it, Escape or Cancel closes it and returns focus to the action",
    "The amount is checked before anything is sent: empty, zero, more than the pot holds or past the top-up limit each get a sentence and focus on the field",
    "New rows fold in at the top of the activity; a move adds a row to both pots",
    "Long pot names scroll in the tab row and long notes truncate; under 320px of card width the balance shrinks",
  ],
  states: [
    { state: "Pot switch", moves: "Tab thumb glides, the balance rolls, the bars grow to the new heights, the activity swaps with folds", timing: "glide spring, 420ms roll, 300ms bars" },
    { state: "Form open", moves: "The form folds in under the actions; the pressed action is outlined", timing: "180ms fold" },
    { state: "Sending", moves: "Submit spins and keeps focus", timing: "until onAction settles" },
    { state: "Done", moves: "Form closes, balance rolls, rows fold in, focus on the action, result announced", timing: "410ms fold" },
    { state: "Declined", moves: "A red sentence in the form; the amount and choice stay", timing: "instant" },
    { state: "Hidden", moves: "Every amount reads as four dots; screen readers hear Hidden", timing: "instant" },
    { state: "Reduced motion", moves: "Digits swap, bars and folds change at once; focus and announcements stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "credits-wallet", title: "Credits Wallet", note: "Prepaid usage credits rather than money." },
    { slug: "payment-form", title: "Payment Form", note: "Card details behind Add money." },
    { slug: "receipt-card", title: "Receipt Card", note: "What to show after a payout." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pots are a tablist with arrow keys, and the balance, goal, chart and actions are its panel. The goal is a progressbar whose value names both amounts. The chart is drawn for the eye and read through a slider named Week, whose value says the week and the money in and out.",
        "Each action is a button with aria-expanded that controls the form. The amount field is labelled with the pot and describes its upper limit; problems are an alert and focus moves to the field. Escape anywhere in the form, Cancel and a successful send all close it and put focus on the button that opened it, so it never falls to the page.",
        "Hide amounts is a pressed toggle. Results and declines are announced politely, with the pot's new balance.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Check every amount again on your server and treat the card's balances as a preview: they change only after onAction resolves, and they are read from props once on mount. Remount the card with a new key to load fresh data.",
      ],
    },
  ],
  whenToUse: ["A money account with pots or envelopes where people move, pay out and add money.", "A balance that needs its recent history and quick actions in the same place."],
  whenNotToUse: [
    "Prepaid credits for an AI product: use [Credits Wallet](/docs/credits-wallet).",
    "Taking a card payment: use [Payment Form](/docs/payment-form).",
    "Invoices and plan changes: use [Usage Billing](/docs/usage-billing).",
  ],
};

export default meta;
