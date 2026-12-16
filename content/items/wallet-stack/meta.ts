import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "wallet-stack",
  title: "Wallet Stack",
  description:
    "A handful of payment cards held as a stack, their tops showing above the front one. Pointing at the stack fans it out, a vertical drag or the arrow keys send the front card down into a pocket and bring the next one forward, and pressing a card raises it above the others while its balance counts up and its latest activity slides in. Drag the open card down, press Escape or Stack to put it back.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["A wallet or accounts screen with a few cards, passes or memberships", "Picking which card to look at before seeing its spending", "Showing balances and recent activity per card"],
  examples: [{ title: "Wallet Stack", controls: ["Cards", "Three Two One", "Open"], registry: ["wallet-stack", "segmented-control"] }],
  registry: ["wallet-stack"],
  props: [
    {
      rows: [
        { name: "cards", type: "WalletStackCard[]", default: "sampleWalletCards", description: "Front card first: { id, issuer, product, last4, holder, expires?, material?, tint?, balance, balanceLabel, activity }. material is \"linen\", \"slate\" or \"tint\" (coloured by tint, any CSS colour or variable)." },
        { name: "activity", type: "WalletStackActivity[]", description: "Per card, latest first: { id, title, detail, amount, kind?, icon? }. Amounts below zero are spending. kind picks a glyph (shop, food, bill, travel, refund); icon replaces it. The open card shows four." },
        { name: "label", type: "string", default: "\"Cards\"", description: "The heading, which also names the stack's group." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "How balances and amounts are formatted." },
        { name: "onOpenChange", type: "(card: WalletStackCard | null) => void", description: "The open card changed, or null when it went back into the stack." },
        { name: "sampleWalletCards", type: "WalletStackCard[]", description: "Three sample cards, exported from wallet-stack-data." },
      ],
    },
  ],
  handles: [
    "Where each card sits is worked out fresh on every frame from four springs (stack position, fan, open, and that card's own lift), so a drag, a key and an interrupted spring all trace the same paths, and cards never swap layers",
    "A drag follows the hand one to one, rubber-bands past the first and last card, and on release lands where the throw points, one card at most from where it started",
    "Switching cards while one is open lowers the old card into the pocket and lifts the new one in a single motion; the balance counts from the old figure to the new one",
    "The stage keeps one height in both states, so nothing below the stack moves when a card opens",
    "Only the cards are drag handles: on them sideways swipes stay with the page (touch-action pan-x) and up-and-down moves belong to the stack, and an open card claims every direction so it can be pulled down. The activity rows and the empty stage scroll the page as usual",
    "Fewer cards shrink the stack's depth; with one card there is nothing to cycle and keys only open and close it",
  ],
  states: [
    { state: "Pointer over the stack", moves: "Cards behind fan further up", timing: "spring" },
    { state: "Next or previous card", moves: "The front card drops into the pocket, the next one steps forward and grows to full size", timing: "spring" },
    { state: "Card opened", moves: "Lifts to the top, the rest tuck into the pocket, balance counts up, rows slide in one after another", timing: "spring, 520ms count, 55ms stagger" },
    { state: "Card put back", moves: "Settles into the stack and the panel fades down", timing: "spring" },
    { state: "Reduced motion", moves: "Every change lands at once; no fan, no count, no stagger", timing: "0ms" },
  ],
  worksWith: [
    { slug: "wallet-card", title: "Wallet Card", note: "One account in depth: pots, a chart and money actions." },
    { slug: "fan-stack", title: "Fan Stack", note: "A decorative hand of any content that fans on hover." },
    { slug: "card-mirror-form", title: "Card Mirror Form", note: "Adding a new card to the wallet." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stack is a group named by the heading with a keyboard hint. Every card is a button whose name carries the issuer, the product, the last four digits, where it sits (2 of 3) and the balance, with aria-expanded and aria-controls pointing at the activity panel. Only the front card is a tab stop; arrow keys, Home and End move the front card and focus with it; Enter or Space opens or closes; Escape closes.",
        "The panel is inert and hidden until a card opens. The Stack button that replaces the page dots while open hands focus back to the card it closes. Moves, opens and closes go to a polite live region. Masked digits and the card art are hidden; only the last four are read.",
      ],
    },
  ],
  whenToUse: ["Three to six cards or passes, looked at one by one.", "Wallet and account overviews in apps with a physical-card feel."],
  whenNotToUse: ["Many accounts or a table of balances: a list reads faster.", "Decorative hands of content: use [Fan Stack](/docs/fan-stack)."],
};

export default meta;
