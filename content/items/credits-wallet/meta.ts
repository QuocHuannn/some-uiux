import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "credits-wallet",
  title: "Credits Wallet",
  description: "Prepaid AI credits for a workspace: the balance with how long it lasts and how much is expiring grants, top-up packs with bonus tiers or a custom amount, auto-recharge below a threshold, the grants and when they lapse, and a ledger of top-ups, usage and grants.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Credit-based pricing for an AI product", "Prepaid balance for API usage", "Auto top-up settings", "Promotional and referral credits that expire"],
  examples: [
    {
      title: "Credits wallet",
      controls: ["Result", "Succeeds Fails", "Balance", "Healthy Low Empty"],
      registry: ["credits-wallet"],
    },
  ],
  registry: ["credits-wallet"],
  props: [
    {
      rows: [
        { name: "workspace", type: "{ name: string; mark?: string }", description: "Who owns the credits, with a two-letter monogram on the balance card." },
        { name: "balance", type: "number", description: "Credits available now. Changes roll to the new number." },
        { name: "dailyBurn", type: "number", description: "Average credits spent a day; gives \"About N days left\" and the runway of the auto-recharge threshold." },
        { name: "grants", type: "CreditGrant[]", description: "id, label, amount, remaining, expiresAt. Live ones are listed soonest first and split out of the balance bar; the ones within expiryWarningDays are flagged." },
        { name: "ledger", type: "LedgerEntry[]", description: "Newest first: id, at (ISO), kind (topup, auto, usage, grant, expiry, refund), description, amount (signed credits) and balance after." },
        { name: "packs", type: "CreditPack[]", description: "id, price (cents), credits, bonus? (extra credits, shown as a percentage), popular?." },
        { name: "custom", type: "{ min: number; max: number }", description: "Allows a custom amount in that range (cents), priced at the pack without a bonus." },
        { name: "autoRecharge / onAutoRechargeChange", type: "AutoRecharge / (next) => Promise<WalletResult>", description: "{ enabled, threshold, packId }. Edits stay a draft with Save and Discard until the callback settles. Read once on mount." },
        { name: "onTopUp", type: "(topUp) => Promise<{ ok: true; message? } | { ok: false; error }>", description: "Buy pressed with { kind: \"pack\", pack } or { kind: \"custom\", price, credits }. Add the ledger entry and the new balance yourself." },
        { name: "today", type: "string (ISO)", description: "For expiry counts, so the server and the browser agree." },
        { name: "paymentMethod / centsPerCredit / expiryWarningDays", type: "string / number / number", default: "— / 1 / 14", description: "Who pays, what one credit is worth and when a grant is flagged." },
        { name: "ledgerRows", type: "number", default: "6", description: "Rows before Show all." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "Money, numbers and dates." },
      ],
    },
  ],
  handles: [
    "Shows the balance in credits and money, how many days it lasts at the recent pace (neutral, then amber under a week, red under three days), and the split between purchased credits and grants.",
    "Warns above everything when the balance is below the auto-recharge threshold with auto-recharge off, and says runs are paused when it reaches zero.",
    "Sells packs with their bonus and a most-picked pack, or a custom amount in a range with a stepper; the buy button says exactly what you get for what price, and the result is announced under it.",
    "Edits auto-recharge as a draft: on or off, the threshold in credits (with the days it covers) and the pack to buy, saved or discarded together.",
    "Lists live grants soonest-expiring first with what is left, a bar and a days-to-expiry badge.",
    "Keeps a ledger of top-ups, auto-recharges, usage, grants, expiries and refunds with a filter, signed amounts, the running balance and Show all.",
  ],
  states: [
    { state: "Buying", moves: "The buy button spins; the packs wait", timing: "none" },
    { state: "Bought", moves: "The balance rolls to the new number and a line under the button says what was added", timing: "AnimatedNumber" },
    { state: "Low", moves: "An amber alert at the top and an amber or red runway badge", timing: "none" },
    { state: "Empty", moves: "A red alert says runs are paused; the balance card drops its bar and runway", timing: "none" },
    { state: "Unsaved auto-recharge", moves: "A footer with Discard and Save appears under the settings", timing: "none" },
    { state: "Reduced motion", moves: "The balance changes without rolling", timing: "none" },
  ],
  worksWith: [
    { slug: "model-pricing-table", title: "Model Pricing Table", note: "The public prices and packs; this is where they are bought." },
    { slug: "usage-meter", title: "Usage meter", note: "Usage against plan limits, for products that mix a plan with credits." },
    { slug: "checkout", title: "Checkout", note: "A first purchase from a card not on file yet." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each part is a labelled region. The packs are a radio group with arrow keys; the custom amount and threshold are spinbuttons with their hint tied by aria-describedby. Purchase and save results are polite live regions, and the ledger is a table with a caption whose credit amounts carry a sign, not only a colour.",
      ],
    },
  ],
  whenToUse: [
    "An AI product that sells prepaid credits, alone or on top of a plan, and wants the balance, buying and history in one place.",
    "Showing promotional credits that expire next to the ones people paid for.",
  ],
  whenNotToUse: [
    "Usage against fixed plan limits with no prepaid balance: use [Usage meter](/docs/usage-meter).",
    "Spend across many teams and budgets: use [Spend Overview](/docs/template-spend-overview).",
  ],
};

export default meta;
