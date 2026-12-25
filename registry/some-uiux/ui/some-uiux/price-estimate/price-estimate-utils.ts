/** @registry part-of="price-estimate" */
/* The sums of an estimate, without React. Amounts are in minor units (cents). */

export type PriceRange = readonly [low: number, high: number];
/** Question id to option id. */
export type PriceAnswers = Readonly<Record<string, string>>;

export interface PriceOption {
  id: string;
  label: string;
  /** What this answer adds to the price: one amount, or a range when even the answer leaves some doubt. Negative for a saving. Default 0. */
  add?: number | PriceRange;
  /** What the sums call it, when the label alone would not say: "Tuning" for "Yes, please". */
  line?: string;
  /** A line shown once it is chosen. */
  note?: string;
}
export interface PriceQuestion {
  id: string;
  ask: string;
  hint?: string;
  options: readonly PriceOption[];
  /** Only asked after one of these answers to an earlier question. */
  when?: { question: string; is: readonly string[] };
}

/** The answer of somebody who does not know. It counts like no answer. */
export const UNSURE = "unsure";

export const addOf = (o: Pick<PriceOption, "add">): PriceRange => (typeof o.add === "number" ? [o.add, o.add] : o.add ? [Math.min(...o.add), Math.max(...o.add)] : [0, 0]);
const plus = (a: PriceRange, b: PriceRange): PriceRange => [a[0] + b[0], a[1] + b[1]];
export const widthOf = (r: PriceRange) => r[1] - r[0];
export const chosenOption = (q: PriceQuestion, a: PriceAnswers) => q.options.find((o) => o.id === a[q.id]);

/** The question this one waits for. It has to stand earlier in the list; anything else is asked always. */
const parentOf = (all: readonly PriceQuestion[], q: PriceQuestion) => (q.when ? all.slice(0, all.indexOf(q)).find((x) => x.id === q.when!.question) : undefined);

/** Whether a question is asked, given the answers so far. */
export function isAsked(all: readonly PriceQuestion[], q: PriceQuestion, a: PriceAnswers): boolean {
  const parent = parentOf(all, q);
  if (!parent) return true;
  const answer = chosenOption(parent, a);
  return !!answer && q.when!.is.includes(answer.id) && isAsked(all, parent, a);
}

/** What a question can still add, together with the questions that hang on it. */
export function rangeOf(all: readonly PriceQuestion[], q: PriceQuestion, a: PriceAnswers): PriceRange {
  const chosen = chosenOption(q, a);
  const ways = (chosen ? [chosen] : q.options).map((o) => all.filter((x) => parentOf(all, x) === q && x.when!.is.includes(o.id)).reduce<PriceRange>((sum, x) => plus(sum, rangeOf(all, x, a)), addOf(o)));
  return ways.length ? [Math.min(...ways.map((w) => w[0])), Math.max(...ways.map((w) => w[1]))] : [0, 0];
}

/** The cheapest and the dearest it can be. Every answer keeps it inside the range from before that answer. */
export const estimatePrice = (base: PriceRange, all: readonly PriceQuestion[], a: PriceAnswers): PriceRange => all.filter((q) => !parentOf(all, q)).reduce<PriceRange>((sum, q) => plus(sum, rangeOf(all, q, a)), base);

const without = (a: PriceAnswers, id: string): PriceAnswers => ({ ...a, [id]: UNSURE });

/** How much narrower the range gets at best once this question is answered. */
export function worthOf(all: readonly PriceQuestion[], q: PriceQuestion, a: PriceAnswers): number {
  const open = widthOf(rangeOf(all, q, without(a, q.id)));
  return Math.max(0, ...q.options.map((o) => open - widthOf(rangeOf(all, q, { ...a, [q.id]: o.id }))));
}
/** How much narrower the range is because of the answer that was given. */
export const tookOff = (all: readonly PriceQuestion[], q: PriceQuestion, a: PriceAnswers): number => widthOf(rangeOf(all, q, without(a, q.id))) - widthOf(rangeOf(all, q, a));

/** Answers to the questions that are asked, without the ones left over from another branch. */
export const askedAnswers = (all: readonly PriceQuestion[], a: PriceAnswers): PriceAnswers => Object.fromEntries(all.filter((q) => isAsked(all, q, a) && a[q.id] !== undefined).map((q) => [q.id, a[q.id]!]));

/** An amount in minor units as text, without ".00" on whole amounts. */
export function priceText(locale: string, currency: string): (minor: number) => string {
  const digits = new Intl.NumberFormat(locale, { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const some = new Intl.NumberFormat(locale, { style: "currency", currency });
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
  return (minor) => (minor % 10 ** digits ? some : whole).format(minor / 10 ** digits).replace("-", "−");
}
