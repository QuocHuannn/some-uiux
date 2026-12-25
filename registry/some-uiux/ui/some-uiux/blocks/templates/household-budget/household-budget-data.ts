/** @registry part-of="template-household-budget" */
/* A made-up household and the shape of its money. Every amount is in minor units of its currency. */

export type Every = "once" | "week" | "two weeks" | "month" | "year";

export interface Person {
  id: string;
  name: string;
}
export interface Pot {
  id: string;
  name: string;
  amount: number;
  goal?: number;
  note?: string;
  /** Its enamel: one of six. */
  enamel: 1 | 2 | 3 | 4 | 5 | 6;
}
export interface Bill {
  id: string;
  name: string;
  amount: number;
  /** The next time it is taken, an ISO day. */
  due: string;
  every: Every;
  /** The day of the month it keeps to, for one on the 29th or later: `due` may be the 28th in February and the 31st again in March. */
  on?: number;
}
export interface Purchase {
  id: string;
  /** ISO day. */
  day: string;
  shop: string;
  amount: number;
  /** "joint" for the shared account, or the id of the person who paid with their own card. */
  paidBy: string;
  /** Missing until somebody has said what it was. `to` is "loaf", a pot, "split" or "own"; `took` is what the pot paid. */
  sorted?: { to: string; took: number };
  /** Put in by one of the two, not by the bank, so it can be taken out again. */
  typed?: boolean;
}
export interface Settlement {
  id: string;
  day: string;
  from: string;
  to: string;
  amount: number;
}

export interface Household {
  name: string;
  locale: string;
  currency: string;
  timeZone: string;
  people: [Person, Person];
  /** The first person's part of what is shared, in hundredths of a percent: 5000 is half. */
  share: number;
  /** In the joint account now, pots included. */
  account: number;
  /** `on` as in a bill: the day of the month when `next` falls in a shorter one. */
  pay: { next: string; every: "two weeks" | "month"; amount: number; on?: number };
  /** The last payday, and what was safe to spend that morning. */
  lastPay: { day: string; loaf: number };
  pots: Pot[];
  bills: Bill[];
  /** Newest first. */
  purchases: Purchase[];
  /** Days cut to a chosen size. */
  sizes: Record<string, number>;
  settled: Settlement[];
}

/** The day the demo is on: a Wednesday, nine days before pay. */
export const DEMO_TODAY = "2027-03-17";

export const HOUSEHOLD: Household = {
  name: "Idris & Maeve",
  locale: "en-GB",
  currency: "GBP",
  timeZone: "Europe/London",
  people: [
    { id: "idris", name: "Idris" },
    { id: "maeve", name: "Maeve" },
  ],
  share: 5000,
  account: 195959,
  pay: { next: "2027-03-26", every: "month", amount: 318400 },
  lastPay: { day: "2027-02-26", loaf: 118000 },
  pots: [
    { id: "ferry", name: "Orkney in July", amount: 41200, goal: 64000, note: "Four on the ferry, and the dog", enamel: 1 },
    { id: "feet", name: "Shoes and coats", amount: 8550, note: "£40 goes in every payday", enamel: 2 },
    { id: "boiler", name: "When the boiler goes", amount: 90300, goal: 120000, note: "It’s from 2009", enamel: 3 },
    { id: "cake", name: "Birthdays", amount: 3800, note: "Next: Tam, 9 April", enamel: 4 },
  ],
  bills: [
    { id: "b1", name: "Broadband", amount: 2999, due: "2027-03-19", every: "month" },
    { id: "b2", name: "Nursery lunches", amount: 1450, due: "2027-03-22", every: "week" },
    { id: "b3", name: "Council tax", amount: 16400, due: "2027-03-22", every: "month" },
    { id: "b4", name: "Rent", amount: 93500, due: "2027-04-01", every: "month" },
    { id: "b5", name: "Gas and electric", amount: 13840, due: "2027-04-03", every: "month" },
    { id: "b6", name: "Car insurance", amount: 38700, due: "2027-05-14", every: "year" },
  ],
  purchases: [
    { id: "p1", day: "2027-03-17", shop: "Great Junction Greengrocer", amount: 1185, paidBy: "joint" },
    { id: "p2", day: "2027-03-16", shop: "Small Feet, children’s shoes", amount: 4600, paidBy: "joint" },
    { id: "p3", day: "2027-03-15", shop: "Pharmacy on Constitution Street", amount: 1860, paidBy: "maeve" },
    { id: "p4", day: "2027-03-14", shop: "Northern Ferries, deposit", amount: 12000, paidBy: "joint" },
    { id: "p5", day: "2027-03-13", shop: "Swimming lessons", amount: 5400, paidBy: "idris", sorted: { to: "split", took: 0 } },
    { id: "p6", day: "2027-03-11", shop: "Vet, for Biscuit", amount: 8235, paidBy: "maeve", sorted: { to: "split", took: 0 } },
    { id: "p7", day: "2027-03-10", shop: "Corner shop", amount: 740, paidBy: "joint", sorted: { to: "loaf", took: 0 } },
    { id: "p8", day: "2027-02-25", shop: "Babysitter, parents’ evening", amount: 6300, paidBy: "maeve", sorted: { to: "split", took: 0 } },
  ],
  sizes: {},
  settled: [{ id: "s1", day: "2027-02-27", from: "idris", to: "maeve", amount: 3150 }],
};
