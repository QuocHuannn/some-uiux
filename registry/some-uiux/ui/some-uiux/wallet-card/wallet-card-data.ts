/** Types and sample data for the Wallet Card. The sample is invented: a freelance translator's account split into pots. */

export interface WalletWeek {
  /** "Dec 8": the week's label, preformatted. */
  label: string;
  /** Money in and out that week, in cents (both positive). */
  in: number;
  out: number;
}

export interface WalletPot {
  id: string;
  name: string;
  /** Cents. */
  balance: number;
  /** A savings target in cents; shows progress under the balance. */
  goal?: number;
  /** Oldest first. The last week is selected at first. */
  weeks: WalletWeek[];
}

export interface WalletEntry {
  id: string;
  potId: string;
  /** Preformatted day, such as "Dec 14". */
  at: string;
  title: string;
  detail?: string;
  /** Signed cents: positive in, negative out. */
  amount: number;
}

export type WalletActionKind = "payout" | "move" | "topup";

export interface WalletAction {
  kind: WalletActionKind;
  /** The pot the money leaves (payout, move) or arrives in (topup). */
  potId: string;
  /** Cents, positive. */
  amount: number;
  /** payout: the bank account; move: the receiving pot id; topup: the card. */
  to: string;
}

export const SAMPLE_POTS: WalletPot[] = [
  {
    id: "everyday",
    name: "Everyday",
    balance: 482317,
    weeks: [
      { label: "Oct 20", in: 64000, out: 31240 },
      { label: "Oct 27", in: 0, out: 22810 },
      { label: "Nov 3", in: 152000, out: 48300 },
      { label: "Nov 10", in: 38500, out: 19920 },
      { label: "Nov 17", in: 0, out: 61400 },
      { label: "Nov 24", in: 247500, out: 33150 },
      { label: "Dec 1", in: 96000, out: 14259 },
      { label: "Dec 8", in: 210000, out: 85760 },
    ],
  },
  {
    id: "tax",
    name: "Tax set-aside",
    balance: 1164000,
    weeks: [
      { label: "Oct 20", in: 16000, out: 0 },
      { label: "Oct 27", in: 0, out: 0 },
      { label: "Nov 3", in: 38000, out: 0 },
      { label: "Nov 10", in: 9600, out: 0 },
      { label: "Nov 17", in: 0, out: 212000 },
      { label: "Nov 24", in: 61900, out: 0 },
      { label: "Dec 1", in: 24000, out: 0 },
      { label: "Dec 8", in: 63000, out: 0 },
    ],
  },
  {
    id: "laptop",
    name: "New laptop",
    balance: 86250,
    goal: 180000,
    weeks: [
      { label: "Oct 20", in: 2500, out: 0 },
      { label: "Oct 27", in: 10000, out: 0 },
      { label: "Nov 3", in: 2500, out: 0 },
      { label: "Nov 10", in: 2500, out: 0 },
      { label: "Nov 17", in: 25000, out: 0 },
      { label: "Nov 24", in: 2500, out: 0 },
      { label: "Dec 1", in: 2500, out: 0 },
      { label: "Dec 8", in: 2500, out: 0 },
    ],
  },
];

export const SAMPLE_ENTRIES: WalletEntry[] = [
  { id: "e1", potId: "everyday", at: "Dec 14", title: "Train to Ghent", detail: "Interpreting day", amount: -4260 },
  { id: "e2", potId: "everyday", at: "Dec 12", title: "To Tax set-aside", detail: "30% of invoice 0193", amount: -63000 },
  { id: "e4", potId: "tax", at: "Dec 12", title: "From Everyday", detail: "30% of invoice 0193", amount: 63000 },
  { id: "e3", potId: "everyday", at: "Dec 11", title: "Invoice 0193 paid", detail: "Marlow & Finch Legal", amount: 210000 },
  { id: "e5", potId: "everyday", at: "Dec 9", title: "Co-working desk", detail: "December", amount: -18500 },
  { id: "e6", potId: "laptop", at: "Dec 8", title: "Weekly round-up", amount: 2500 },
  { id: "e7", potId: "everyday", at: "Dec 5", title: "Invoice 0191 paid", detail: "Haverly Medical", amount: 96000 },
  { id: "e8", potId: "everyday", at: "Dec 3", title: "Cloud backup", detail: "Yearly plan", amount: -9999 },
  { id: "e9", potId: "tax", at: "Dec 2", title: "From Everyday", detail: "25% of invoice 0191", amount: 24000 },
];

export const SAMPLE_PAYOUT_ACCOUNTS = ["Current account ending 2207", "Joint account ending 5518"];
export const SAMPLE_CARDS = ["Debit card ending 0904"];
