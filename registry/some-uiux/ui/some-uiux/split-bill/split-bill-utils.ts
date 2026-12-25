/** @registry part-of="split-bill" */
/** Pure parts of SplitBill: all amounts are whole minor units (cents, or yen), and every split adds up to what was split. No React. */

export interface BillPerson {
  id: string;
  name: string;
  avatar?: string;
}
export interface BillItem {
  id: string;
  name: string;
  /** Price of the whole line in minor units. Negative for a discount. */
  amount: number;
  /** Shown before the name, "2 ×". The amount already counts them all. */
  quantity?: number;
  /** Parts by person id. { ana: 1, ben: 1 } is half each, { ana: 2, ben: 1 } two thirds and one third. Empty: nobody yet. */
  shares: Readonly<Record<string, number>>;
}
export interface BillValue {
  people: readonly BillPerson[];
  items: readonly BillItem[];
  /** Tax or service charge that is added to the lines, in minor units. Leave it at 0 when the prices include it. */
  tax: number;
  /** A percentage of the lines, or an amount in minor units. */
  tip: { percent: number } | { amount: number };
  /** Who paid the restaurant: one person, or an amount for each. Null: not known yet. */
  paid: string | Readonly<Record<string, number>> | null;
}
export const EMPTY_BILL: BillValue = { people: [], items: [], tax: 0, tip: { percent: 0 }, paid: null };

/** An amount as whole minor units. 19.99 * 100 is a hair off 1999, and one that is missing counts as nothing. */
const whole = (amount: number) => (Number.isFinite(amount) ? Math.round(amount) : 0);

/**
 * Splits a whole number by weights with the largest-remainder rule: everybody gets their part rounded down, and the units
 * that are left go to those who lost most by it. `carry` is what earlier roundings already cost (or gave) each of them, so
 * that over a long bill the same person is not rounded up every time. The parts always add up to `total`.
 */
export function splitAmount(amount: number, weights: readonly number[], carry: readonly number[] = []): number[] {
  if (!weights.length) return [];
  const total = whole(amount);
  if (total < 0) return splitAmount(-total, weights, carry.map((c) => -c)).map((v) => (v ? -v : 0));
  const clean = weights.map((w) => (w > 0 && Number.isFinite(w) ? w : 0));
  const sum = clean.reduce((a, b) => a + b, 0);
  const parts = sum ? clean : clean.map(() => 1);
  const of = sum || parts.length;
  const ideal = parts.map((w, i) => (w ? (total * w) / of + (carry[i] ?? 0) : 0));
  // A hair above a whole number is that number: 2.9999999996 is a rounding error of the machine, not a share.
  const out = ideal.map((v) => Math.max(0, Math.floor(v + 1e-7)));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = parts.map((_, i) => i).filter((i) => parts[i]);
  while (left !== 0) {
    const by = Math.sign(left);
    let pick = -1;
    let most = -Infinity;
    for (const i of order) {
      if (by < 0 && out[i]! <= 0) continue;
      const lost = (ideal[i]! - out[i]!) * by;
      if (lost > most + 1e-7) {
        most = lost;
        pick = i;
      }
    }
    // Whole rounds at once would only be needed for a carry of many units, which roundings never add up to.
    out[pick]! += by;
    left -= by;
  }
  return out;
}

export interface PersonBill {
  /** Null: the lines nobody has taken yet. */
  id: string | null;
  items: { id: string; amount: number }[];
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
}
export interface Transfer {
  from: string;
  to: string;
  amount: number;
}
export interface BillResult {
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  /** In the order of `people`; then, when there are any, the lines nobody has taken. */
  people: PersonBill[];
  /** Total of what nobody has taken, with its part of tax and tip. */
  open: number;
  /** What was paid so far minus the total: 0 when it fits, negative when some is missing. */
  difference: number;
  /** The fewest hand-overs this gets by with. Empty until the bill is paid and every line is taken. */
  transfers: Transfer[];
}

/** Whole minor units of a tip. A percentage is of the lines, before tax. */
export const tipAmount = (tip: BillValue["tip"], subtotal: number) => Math.max(0, whole("amount" in tip ? tip.amount : (Math.max(0, subtotal) * tip.percent) / 100 + 1e-9));

/** Everything the bill comes to. Lines add up across and down: each line over the people, and each person over the lines. */
export function computeBill(bill: BillValue): BillResult {
  const ids: (string | null)[] = [...bill.people.map((p) => p.id), null];
  const exact = ids.map(() => 0);
  const given = ids.map(() => 0);
  const carry = () => exact.map((e, i) => e - given[i]!);
  const people: PersonBill[] = ids.map((id) => ({ id, items: [], subtotal: 0, tax: 0, tip: 0, total: 0 }));
  const share = (total: number, weights: number[]) => {
    const sum = weights.reduce((a, b) => a + b, 0);
    const parts = splitAmount(total, weights, carry());
    parts.forEach((v, i) => {
      exact[i]! += sum ? (total * weights[i]!) / sum : total / weights.length;
      given[i]! += v;
    });
    return parts;
  };
  let subtotal = 0;
  for (const item of bill.items) {
    const price = whole(item.amount);
    subtotal += price;
    const weights = ids.map((id) => (id === null ? 0 : Math.max(0, item.shares[id] ?? 0)));
    if (!weights.some(Boolean)) weights[weights.length - 1] = 1;
    share(price, weights).forEach((amount, i) => {
      if (!weights[i]) return;
      people[i]!.items.push({ id: item.id, amount });
      people[i]!.subtotal += amount;
    });
  }
  // Tax and tip go by what each has ordered. With nothing ordered they are shared evenly between the people.
  const eaten = exact.map((e) => Math.max(0, e));
  const weights = eaten.some(Boolean) ? eaten : ids.map((id) => (id === null && bill.people.length ? 0 : 1));
  const tax = Math.max(0, whole(bill.tax));
  const tip = tipAmount(bill.tip, subtotal);
  share(tax, weights).forEach((v, i) => (people[i]!.tax = v));
  share(tip, weights).forEach((v, i) => (people[i]!.tip = v));
  for (const p of people) p.total = p.subtotal + p.tax + p.tip;
  const total = subtotal + tax + tip;
  const open = people[people.length - 1]!.total;
  const none = people[people.length - 1]!;
  // A free line does not have to be taken by anybody, and two open lines that cancel out are still open.
  const untaken = none.total !== 0 || none.items.some((i) => i.amount);
  if (!none.items.length && !none.total) people.pop();

  const paid = (id: string) => (typeof bill.paid === "string" ? (bill.paid === id ? total : 0) : whole(bill.paid?.[id] ?? 0));
  const sum = bill.people.reduce((n, p) => n + paid(p.id), 0);
  const settled = bill.paid !== null && sum === total && !untaken;
  const transfers = settled ? settle(bill.people.map((p, i) => ({ id: p.id, amount: paid(p.id) - people[i]!.total }))) : [];
  return { subtotal, tax, tip, total, people, open, difference: bill.paid === null ? -total : sum - total, transfers };
}

/** Who gives how much to whom, from what each is owed (positive) or owes (negative). At most one hand-over fewer than people. */
export function settle(balances: readonly { id: string; amount: number }[]): Transfer[] {
  const owe = balances.filter((b) => b.amount < 0).map((b) => ({ id: b.id, left: -b.amount })).sort((a, b) => b.left - a.left);
  const get = balances.filter((b) => b.amount > 0).map((b) => ({ id: b.id, left: b.amount })).sort((a, b) => b.left - a.left);
  const out: Transfer[] = [];
  // First the pairs that cancel out at once, then the largest debt to the largest claim.
  for (const o of owe) {
    const g = get.find((x) => x.left === o.left);
    if (!g) continue;
    out.push({ from: o.id, to: g.id, amount: o.left });
    o.left = g.left = 0;
  }
  for (const o of owe)
    while (o.left > 0) {
      const g = get.reduce((best, x) => (x.left > best.left ? x : best));
      const amount = Math.min(o.left, g.left);
      if (!amount) break;
      out.push({ from: o.id, to: g.id, amount });
      o.left -= amount;
      g.left -= amount;
    }
  return out;
}
