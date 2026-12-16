import type { WalletStackCard } from "./wallet-stack";

/** Sample cards for demos: three made-up cards with a few weeks of activity each. Amounts below zero are spending. */
export const sampleWalletCards: WalletStackCard[] = [
  {
    id: "household",
    issuer: "Bramble Bank",
    product: "Household",
    last4: "2290",
    holder: "Amara Osei",
    expires: "04/30",
    material: "linen",
    balance: 2140.15,
    balanceLabel: "Available",
    activity: [
      { id: "h1", title: "Fern & Co greengrocer", detail: "Groceries, Tue", amount: -38.4, kind: "shop" },
      { id: "h2", title: "Refund, Lumen Lamps", detail: "Returned order, Mon", amount: 74.0, kind: "refund" },
      { id: "h3", title: "Harbourside Water", detail: "Direct debit, 2 Mar", amount: -61.25, kind: "bill" },
      { id: "h4", title: "Rye Street Bakery", detail: "Food, 1 Mar", amount: -6.8, kind: "food" },
    ],
  },
  {
    id: "travel",
    issuer: "Orbit",
    product: "Travel card",
    last4: "6618",
    holder: "Amara Osei",
    expires: "10/28",
    material: "slate",
    balance: 612.9,
    balanceLabel: "Spent this trip",
    activity: [
      { id: "t1", title: "Night train, Linz to Venice", detail: "Rail, Fri", amount: -129.0, kind: "travel" },
      { id: "t2", title: "Canal View Hostel", detail: "Two nights, Thu", amount: -96.5, kind: "bill" },
      { id: "t3", title: "Split with Jonas", detail: "Paid back, Thu", amount: 48.25, kind: "refund" },
    ],
  },
  {
    id: "library",
    issuer: "Northgate Library",
    product: "Member pass",
    last4: "0457",
    holder: "Amara Osei",
    material: "tint",
    tint: "var(--chart-2)",
    balance: 4.6,
    balanceLabel: "Print credit",
    activity: [
      { id: "l1", title: "Printing, 12 pages", detail: "Study room 3, Wed", amount: -1.2, kind: "shop" },
      { id: "l2", title: "Credit top-up", detail: "Front desk, 20 Feb", amount: 5.0, kind: "refund" },
    ],
  },
];
