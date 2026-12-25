/** @registry part-of="template-household-budget" */
/* The sums of the app, without React. Money is in minor units and never divided without saying where the odd cents go. */
import { wallTime } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { Bill, Every, Household, Person, Purchase, Settlement } from "./household-budget-data";

/* ── Days: ISO strings on the household's calendar ── */

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => isoOf(utc(iso) + n * 86400000);
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86400000);
export const dayText = (iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(iso)));
export function dayWord(iso: string, today: string, locale: string): string {
  const n = daysBetween(today, iso);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : dayText(iso, locale, Math.abs(n) < 7 ? { weekday: "long" } : { weekday: "short", day: "numeric", month: "short" });
}
export function todayIn(timeZone: string, t: Date | number): string {
  const w = wallTime(t, timeZone);
  return `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
}

/** The n-th time after `first`. Months are counted from `first`, so the 31st comes back after February; `on` brings it back when `first` is itself in a short month. */
export function nthTime(first: string, every: Every, n: number, on?: number): string {
  if (every === "once" || n === 0) return first;
  if (every === "week") return addDays(first, n * 7);
  if (every === "two weeks") return addDays(first, n * 14);
  const [y = 0, m = 1, d = 1] = first.split("-").map(Number);
  const month = m - 1 + n * (every === "year" ? 12 : 1);
  const last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  return isoOf(Date.UTC(y, month, Math.min(on ?? d, last)));
}

/** Every day a bill falls due from its next date up to, and not including, `end`. */
export function dueBefore(b: Pick<Bill, "due" | "every" | "on">, end: string): string[] {
  const out: string[] = [];
  for (let n = 0; n < 60; n++) {
    const day = nthTime(b.due, b.every, n, b.on);
    if (day >= end) break;
    out.push(day);
    if (b.every === "once") break;
  }
  return out;
}

/* ── What is safe ── */

export const inPots = (h: Pick<Household, "pots">) => h.pots.reduce((a, p) => a + p.amount, 0);
export const billsBefore = (h: Pick<Household, "bills">, end: string) => h.bills.reduce((a, b) => a + b.amount * dueBefore(b, end).length, 0);
/** In the joint account, less what the pots hold and less every bill that falls due before payday. Below zero when that is more than there is. */
export const safe = (h: Household) => h.account - inPots(h) - billsBefore(h, h.pay.next);

/** Paid today from the joint account and not taken from a pot. */
export const eatenOn = (h: Pick<Household, "purchases">, day: string) => h.purchases.reduce((a, p) => (p.day === day && p.paidBy === "joint" ? a + p.amount - (p.sorted?.took ?? 0) : a), 0);

export interface Slice {
  day: string;
  amount: number;
  /** Cut to a chosen size. */
  fixed: boolean;
}
export interface Cut {
  /** What is safe to spend until payday; can be below zero. */
  safe: number;
  /** Days left, with today. */
  days: number;
  today: { slice: number; eaten: number; left: number; over: number };
  /** The days after today. */
  rest: Slice[];
}

/** Shares an amount out over the days: chosen sizes first, the rest evenly, with the odd cents on the earliest days. */
function share(total: number, days: readonly string[], sizes: Readonly<Record<string, number>>): Slice[] {
  let left = Math.max(0, total);
  const out = days.map((day): Slice => {
    const size = sizes[day];
    if (size === undefined) return { day, amount: 0, fixed: false };
    const amount = Math.min(size, left);
    left -= amount;
    return { day, amount, fixed: true };
  });
  const open = out.filter((s) => !s.fixed);
  if (!open.length) {
    // Every day has a size of its own: what is over goes to the first.
    if (out[0]) out[0].amount += left;
    return out;
  }
  const each = Math.floor(left / open.length);
  let odd = left - each * open.length;
  for (const s of open) s.amount = each + (odd-- > 0 ? 1 : 0);
  return out;
}

/** Cuts the loaf: a slice a day until payday. Today's was cut this morning, so what has been eaten since comes off it first and only then off the other days. */
export function cut(h: Household, today: string): Cut {
  const s = safe(h);
  const n = Math.max(1, daysBetween(today, h.pay.next));
  const days = Array.from({ length: n }, (_, i) => addDays(today, i));
  const eaten = eatenOn(h, today);
  const morning = share(s + eaten, days, h.sizes);
  const slice = morning[0]?.amount ?? 0;
  const left = Math.max(0, Math.min(slice - eaten, s));
  const over = Math.max(0, eaten - slice);
  return { safe: s, days: n, today: { slice, eaten, left, over }, rest: over > 0 || left < slice - eaten ? share(s - left, days.slice(1), h.sizes) : morning.slice(1) };
}

/** What would be left by now if every day since payday had cost the same. */
export const evenPace = (h: Household, today: string) => Math.round((h.lastPay.loaf * Math.max(0, daysBetween(today, h.pay.next))) / Math.max(1, daysBetween(h.lastPay.day, h.pay.next)));

/** The next loaf, before anything is put in pots: pay less the bills until the payday after it. */
export function nextLoaf(h: Household): { from: string; safe: number; perDay: number } {
  const end = nthTime(h.pay.next, h.pay.every, 1, h.pay.on);
  const bills = billsBefore(h, end) - billsBefore(h, h.pay.next);
  const s = h.pay.amount - bills;
  return { from: h.pay.next, safe: s, perDay: Math.floor(Math.max(0, s) / Math.max(1, daysBetween(h.pay.next, end))) };
}

/* ── Between the two ── */

/** How a shared amount splits. The first person's part is rounded, the second pays the rest, so the two always add up. */
export function split(amount: number, share: number): [number, number] {
  const first = Math.round((amount * share) / 10000);
  return [first, amount - first];
}

/** Everything between the two, oldest first, with what each does to the second person's debt. */
function account(h: Household): { day: string; by: number; shared?: Purchase; sent?: Settlement }[] {
  const [a] = h.people;
  const shared = [...h.purchases]
    .reverse()
    .filter((p) => p.paidBy !== "joint" && p.sorted?.to === "split")
    .map((p) => {
      const [first, second] = split(p.amount, h.share);
      return { day: p.day, by: p.paidBy === a.id ? second : -first, shared: p };
    });
  const sent = [...h.settled].reverse().map((s) => ({ day: s.day, by: s.to === a.id ? -s.amount : s.amount, sent: s }));
  return [...shared, ...sent].sort((x, y) => x.day.localeCompare(y.day));
}

/** What the second person owes the first, in minor units; below zero when it is the other way round. */
export const owed = (h: Household) => account(h).reduce((sum, x) => sum + x.by, 0);

/** What makes up the debt, newest first: everything since the two were last even. When they are now, the payment that did it. */
export function sinceEven(h: Household): { shared?: Purchase; sent?: Settlement }[] {
  const rows = account(h);
  let sum = 0;
  let from = 0;
  rows.forEach((x, i) => {
    sum += x.by;
    if (sum === 0) from = i + 1;
  });
  return (from === rows.length ? rows.filter((x) => x.sent).slice(-1) : rows.slice(from)).reverse();
}
export function debt(h: Household): { from: Person; to: Person; amount: number } | null {
  const n = owed(h);
  const [a, b] = h.people;
  return n === 0 ? null : n > 0 ? { from: b, to: a, amount: n } : { from: a, to: b, amount: -n };
}

/* ── Changes: each gives a new household and leaves the old one alone ── */

export const LOAF = "loaf";
export type Change =
  | { kind: "sort"; id: string; to: string }
  | { kind: "unsort"; id: string }
  | { kind: "add"; purchase: Omit<Purchase, "id" | "sorted" | "typed">; to: string }
  | { kind: "drop"; id: string }
  | { kind: "move"; from: string; to: string; amount: number }
  | { kind: "bill"; bill: Omit<Bill, "id"> }
  | { kind: "unbill"; id: string }
  | { kind: "size"; day: string; amount: number | null }
  | { kind: "settle"; from: string; to: string; amount: number; day: string }
  | { kind: "payday"; amount: number; day: string }
  | { kind: "undo" };

const change = (pots: Household["pots"], id: string, by: number) => pots.map((p) => (p.id === id ? { ...p, amount: p.amount + by } : p));
const nextId = (h: Household, prefix: string) => {
  const used = new Set([...h.purchases, ...h.bills, ...h.settled].map((x) => x.id));
  let n = used.size + 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
};

export function apply(h: Household, c: Change): Household {
  switch (c.kind) {
    case "sort": {
      const p = h.purchases.find((x) => x.id === c.id);
      if (!p) return h;
      const pot = p.paidBy === "joint" ? h.pots.find((x) => x.id === c.to) : undefined;
      // A pot pays what it can. The rest stays with the loaf, which has paid for all of it so far.
      const took = pot ? Math.min(pot.amount, p.amount) : 0;
      const back = p.sorted?.took ?? 0;
      const pots = change(back ? change(h.pots, p.sorted?.to ?? "", back) : h.pots, c.to, -took);
      return { ...h, pots, purchases: h.purchases.map((x) => (x.id === c.id ? { ...x, sorted: { to: c.to, took } } : x)) };
    }
    case "unsort": {
      const was = h.purchases.find((x) => x.id === c.id)?.sorted;
      if (!was) return h;
      return { ...h, pots: change(h.pots, was.to, was.took), purchases: h.purchases.map((x) => (x.id === c.id ? { ...x, sorted: undefined } : x)) };
    }
    case "add": {
      const id = nextId(h, "p");
      const purchases = [{ ...c.purchase, id, typed: true }, ...h.purchases].sort((a, b) => b.day.localeCompare(a.day));
      return apply({ ...h, account: h.account - (c.purchase.paidBy === "joint" ? c.purchase.amount : 0), purchases }, { kind: "sort", id, to: c.to });
    }
    case "drop": {
      const p = h.purchases.find((x) => x.id === c.id);
      if (!p) return h;
      const back = apply(h, { kind: "unsort", id: c.id });
      return { ...back, account: back.account + (p.paidBy === "joint" ? p.amount : 0), purchases: back.purchases.filter((x) => x.id !== c.id) };
    }
    case "move":
      return { ...h, pots: change(change(h.pots, c.from, -c.amount), c.to, c.amount) };
    case "bill": {
      const day = Number(c.bill.due.slice(8));
      const bill = { ...c.bill, id: nextId(h, "b"), ...(day > 28 && { on: day }) };
      return { ...h, bills: [...h.bills, bill].sort((a, b) => a.due.localeCompare(b.due)) };
    }
    case "unbill":
      return { ...h, bills: h.bills.filter((b) => b.id !== c.id) };
    case "size": {
      const sizes = { ...h.sizes };
      if (c.amount === null) delete sizes[c.day];
      else sizes[c.day] = c.amount;
      return { ...h, sizes };
    }
    case "settle":
      return { ...h, settled: [{ id: nextId(h, "s"), day: c.day, from: c.from, to: c.to, amount: c.amount }, ...h.settled] };
    case "payday": {
      let n = 1;
      while (nthTime(h.pay.next, h.pay.every, n, h.pay.on) <= c.day) n++;
      const paid = { ...h, account: h.account + c.amount, pay: { ...h.pay, next: nthTime(h.pay.next, h.pay.every, n, h.pay.on) } };
      return { ...paid, lastPay: { day: c.day, loaf: Math.max(0, safe(paid) + eatenOn(paid, c.day)) } };
    }
    case "undo":
      return h;
  }
}

/** What can be moved out of a pot, or out of the loaf. */
export const available = (h: Household, id: string) => (id === LOAF ? Math.max(0, safe(h)) : (h.pots.find((p) => p.id === id)?.amount ?? 0));

export function moveProblem(h: Household, from: string, to: string, amount: number | null, money: (n: number) => string): string | null {
  if (from === to) return "Choose two different places";
  if (!amount) return "How much?";
  const most = available(h, from);
  if (amount > most) return most ? `There’s ${money(most)} in there` : "There’s nothing in there";
  return null;
}
