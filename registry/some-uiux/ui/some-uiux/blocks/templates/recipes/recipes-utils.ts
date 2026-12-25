/** @registry part-of="template-recipes" */
/* The kitchen sums, without React: amounts for any number of people, the pan they need, how long it takes, and one shopping list out of several dishes. */
import type { Aisle, Dish, Ingredient, Kitchen, Recipe, Step } from "./recipes-data";

export type Units = "metric" | "us";

/* ── Amounts ── */

/**
 * How much of something for `people`. Most things grow with the number of people. What seasons, coats a pan or burns
 * ("slow") grows more slowly, and a "fixed" one not at all.
 */
export function amountFor(i: Pick<Ingredient, "amount" | "grow">, base: number, people: number): number {
  const by = people / base;
  return i.grow === "fixed" ? i.amount : i.grow === "slow" ? i.amount * by ** 0.7 : i.amount * by;
}

const near = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);
const up = (n: number, step: number) => Math.max(step, Math.ceil(n / step - 1e-9) * step);
const FRACTIONS: [number, string][] = [
  [0, ""],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [1 / 2, "½"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [1, ""],
];
/** The nearest amount a measuring cup or spoon can hold: quarters, thirds and halves. */
export function measure(n: number): { value: number; text: string } {
  const whole = Math.floor(n + 1e-9);
  const rest = n - whole;
  let best = FRACTIONS[0]!;
  for (const f of FRACTIONS) if (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) - 1e-9) best = f;
  const value = whole + best[0];
  if (value < 0.25) return { value: 0.25, text: "¼" };
  const w = best[0] === 1 ? whole + 1 : whole;
  return { value, text: `${w || !best[1] ? w : ""}${best[1]}` };
}
const halves = (n: number): string => `${Math.floor(n) || (n % 1 ? "" : 0)}${n % 1 ? "½" : ""}`;

const TSP = 4.93;
const TBSP = 14.79;
const CUP = 236.6;
const OZ = 28.35;

/** Grams or millilitres as a scale shows them: finer steps for small amounts. `buying` never rounds down. */
export function scaleStep(n: number): number {
  return n < 20 ? 1 : n < 100 ? 5 : n < 500 ? 10 : 25;
}

function spoons(tsp: number, to = near): string {
  if (tsp < 2.75) return `${measure(tsp).text}\u00a0tsp`;
  const t = to(tsp / 3, 0.5);
  return `${halves(t)}\u00a0tbsp`;
}

/** Something you count: whole, or in halves where half can be used. */
export const countOf = (n: number, half?: boolean) => (half ? near(n, 0.5) : Math.max(1, Math.round(n)));

/** What to put in the basket: whole packs where a shop only has those. */
export function buyText(i: Ingredient, n: number, units: Units): string {
  if (!i.pack) return `${amountText(i, n, units, true)} ${nameFor(i, n, true)}`;
  const packs = Math.ceil(n / i.pack.holds - 1e-9);
  return `${packs} ${packs > 1 ? i.pack.many : i.pack.one}`;
}

/** The amount alone: "240 g", "1 cup", "2 tbsp", "1½". */
export function amountText(i: Ingredient, n: number, units: Units, buying = false): string {
  const to = buying ? up : near;
  switch (i.unit) {
    case "g":
      if (units === "metric") return n >= 1000 ? `${Number((to(n, 50) / 1000).toFixed(2))}\u00a0kg` : `${to(n, scaleStep(n))}\u00a0g`;
      // Cups only where people measure with cups; a shop sells by weight.
      if (i.cup && !buying) return n / i.cup < 0.22 ? spoons((n / i.cup) * 48) : cups(n / i.cup);
      return ounces(n, buying);
    case "ml":
      if (units === "metric") return n >= 1000 ? `${Number((to(n, 50) / 1000).toFixed(2))}\u00a0l` : `${to(n, scaleStep(n))}\u00a0ml`;
      return buying ? `${up(n / 29.57, 1)}\u00a0fl\u00a0oz` : n < TBSP * 3.6 ? spoons(n / TSP) : cups(n / CUP);
    case "tsp":
      return spoons(n, to);
    case "tbsp":
      return spoons(n * 3, to);
    default:
      return buying ? `${Math.ceil(n - 1e-9)}` : halves(countOf(n, i.half));
  }
}
const cups = (n: number) => {
  const m = measure(n);
  return `${m.text}\u00a0${m.value > 1 ? "cups" : "cup"}`;
};
const ozStep = (oz: number) => (oz < 1.5 ? 0.25 : oz < 8 ? 0.5 : 1);
function ounces(n: number, buying: boolean): string {
  const oz = (buying ? up : near)(n / OZ, ozStep(n / OZ));
  if (oz < 16) return `${measure(oz).text}\u00a0oz`;
  return `${Math.floor(oz / 16)}\u00a0lb${oz % 16 ? `\u00a0${oz % 16}\u00a0oz` : ""}`;
}

/** What the rounded amount really is, in the ingredient's own unit. For checking that rounding never changes a dish. */
export function spoken(i: Ingredient, n: number, units: Units): number {
  const back = (tsp: number) => (tsp < 2.75 ? measure(tsp).value : near(tsp / 3, 0.5) * 3);
  switch (i.unit) {
    case "g":
      if (units === "metric") return n >= 1000 ? near(n, 50) : near(n, scaleStep(n));
      if (i.cup) return n / i.cup < 0.22 ? (back((n / i.cup) * 48) / 48) * i.cup : measure(n / i.cup).value * i.cup;
      return near(n / OZ, ozStep(n / OZ)) * OZ;
    case "ml":
      if (units === "metric") return n >= 1000 ? near(n, 50) : near(n, scaleStep(n));
      return n < TBSP * 3.6 ? back(n / TSP) * TSP : measure(n / CUP).value * CUP;
    case "tsp":
      return back(n);
    case "tbsp":
      return back(n * 3) / 3;
    default:
      return countOf(n, i.half);
  }
}

const COUNTED = (i: Ingredient) => i.unit !== "g" && i.unit !== "ml" && i.unit !== "tsp" && i.unit !== "tbsp";
/** The name that goes with an amount: "leek" for one or half of one, "leeks" for two. */
export const nameFor = (i: Ingredient, n: number, buying = false) => (COUNTED(i) && (buying ? Math.ceil(n - 1e-9) : countOf(n, i.half)) > 1 ? (i.many ?? i.name) : i.name);

/** "75°C" or "167°F". Rounded up, because these are the least a middle has to reach. */
export const temperature = (celsius: number, units: Units) => (units === "metric" ? `${celsius}°C` : `${Math.ceil((celsius * 9) / 5 + 32)}°F`);
export const lengthText = (cm: number, units: Units) => (units === "metric" ? `${cm}\u00a0cm` : `${near(cm / 2.54, 0.5) % 1 ? halves(near(cm / 2.54, 0.5)) : near(cm / 2.54, 0.5)}\u00a0inch`);

/* ── The pan ── */

export interface Fit {
  /** Across, in cm. */
  size: number;
  /** 1, or more when the biggest pan cannot hold it all at once. */
  batches: number;
}

/** A pot is filled to three quarters, a frying pan covered to four fifths, or it steams and boils over. */
export const potHolds = (cm: number) => Math.PI * (cm / 2) ** 2 * (cm * 0.52) * 0.75;
export const panHolds = (cm: number) => Math.PI * ((cm - 3) / 2) ** 2 * 0.8;

/** The smallest pan of the cook's that takes it, or the biggest with a number of batches. */
export function panFor(d: Dish, people: number): Fit {
  const holds = d.vessel === "pot" ? potHolds : panHolds;
  const need = d.need * people;
  const sizes = [...d.sizes].sort((a, b) => a - b);
  const size = sizes.find((s) => holds(s) >= need);
  if (size) return { size, batches: 1 };
  const biggest = sizes[sizes.length - 1] ?? 28;
  // Pieces are not cut to fill a corner: a batch is a whole number of them.
  const each = d.piece ? Math.max(1, Math.floor(holds(biggest) / d.piece.area)) : 0;
  return { size: biggest, batches: d.piece ? Math.ceil((d.piece.per * people) / each) : Math.ceil(need / holds(biggest)) };
}
export const dishAt = (r: Recipe, place: string | undefined) => r.dishes.find((d) => d.place === place);
/** More than the cook would make it for, or more than fits: only single pieces can be done in batches. */
export const tooMany = (r: Recipe, people: number) => people > r.most || r.dishes.some((d) => !d.piece && panFor(d, people).batches > 1);

/* ── Time ── */

export interface Slot {
  /** Minutes after you start. */
  from: number;
  /** When your hands are free again. */
  to: number;
  /** When the timer started in this step rings. */
  rings?: number;
  batches: number;
}

export const batchesOf = (r: Recipe, s: Step, people: number) => (s.batch ? (panFor(dishAt(r, s.place) ?? r.dishes[0]!, people).batches) : 1);

/** Hands do one thing after another; pans go on by themselves. A step can wait for a timer that was started earlier. */
export function schedule(r: Recipe, people: number): Slot[] {
  const rings = new Map<string, number>();
  let at = 0;
  return r.steps.map((s) => {
    const from = Math.max(at, s.after ? (rings.get(s.after) ?? 0) : 0);
    const batches = batchesOf(r, s, people);
    const hands = s.minutes + Math.max(0, people - r.serves) * (s.each ?? 0);
    // Batches are stood over: the next one starts when the last comes out.
    const to = s.batch ? from + batches * (hands + (s.timer?.minutes ?? 0)) : from + hands;
    const ring = s.timer ? (s.batch ? to : to + s.timer.minutes) : undefined;
    if (s.timer && ring !== undefined) rings.set(s.timer.id, ring);
    at = to;
    return { from, to, rings: ring, batches };
  });
}
export const minutesFor = (r: Recipe, people: number) => Math.round(Math.max(...schedule(r, people).flatMap((s) => [s.to, s.rings ?? 0])));
export const minutesText = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
export const clockText = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  const mm = `${Math.floor(s / 60) % 60}`.padStart(2, "0");
  const ss = `${s % 60}`.padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
};

/* ── What to make ── */

/** What has to be bought: not what the cook takes for granted, and not what the dish can do without. */
export const missingFrom = (r: Recipe, have: readonly string[], shelf: readonly string[]) => r.ingredients.filter((i) => !i.optional && !shelf.includes(i.id) && !have.includes(i.id));

export interface Match {
  recipe: Recipe;
  minutes: number;
  missing: Ingredient[];
  fits: boolean;
}
/** Every dish, best first: in time before late, then the fewest things to buy, then the quickest. */
export function findDishes(recipes: readonly Recipe[], k: Pick<Kitchen, "shelf">, w: { minutes: number | null; have: readonly string[]; people: number }): Match[] {
  return recipes
    .map((recipe, at) => {
      const minutes = minutesFor(recipe, w.people);
      const missing = missingFrom(recipe, w.have, k.shelf);
      // With something named, a dish has to use at least one of those things.
      const uses = !w.have.length || recipe.ingredients.some((i) => w.have.includes(i.id));
      return { recipe, minutes, missing, fits: (w.minutes === null || minutes <= w.minutes) && uses && !tooMany(recipe, w.people), at };
    })
    .sort((a, b) => Number(b.fits) - Number(a.fits) || (w.have.length ? a.missing.length - b.missing.length : 0) || (w.have.length || w.minutes !== null || !a.fits ? a.minutes - b.minutes : 0) || a.at - b.at)
    .map(({ recipe, minutes, missing, fits }) => ({ recipe, minutes, missing, fits }));
}

/** "a 28 cm frying pan", "an 11 inch pot". */
export function panText(d: Dish, people: number, units: Units): string {
  const size = lengthText(panFor(d, people).size, units);
  return `${/^(8|11|18)(?!\d)/.test(size) ? "an" : "a"} ${size} ${d.vessel === "pot" ? "pot" : "frying pan"}`;
}

/* ── The step as words ── */

export type Words = (string | { strong: string })[];
/** Fills in `{leeks}` with this many people's amount, `a {pan}`, `{75C}` and `{n}` pieces. */
export function stepWords(r: Recipe, s: Step, people: number, units: Units, text = s.text): Words {
  return text.replaceAll("a {pan}", "{a pan}").split(/(\{[^}]+\})/).filter(Boolean).map((part) => {
    if (!part.startsWith("{")) return part;
    const key = part.slice(1, -1);
    if (/^\d+C$/.test(key)) return { strong: temperature(Number(key.slice(0, -1)), units) };
    if (key === "a pan") return panText(dishAt(r, s.place) ?? r.dishes[0]!, people, units);
    if (key === "pieces") {
      const p = (dishAt(r, s.place) ?? r.dishes[0]!).piece;
      return { strong: String((p?.per ?? 1) * people) };
    }
    const i = r.ingredients.find((x) => x.id === key);
    if (!i) return part;
    const n = amountFor(i, r.serves, people);
    return { strong: `${amountText(i, n, units)} ${i.short ?? nameFor(i, n)}` };
  });
}
export const plain = (w: Words) => w.map((x) => (typeof x === "string" ? x : x.strong)).join("");

/* ── The shopping list ── */

export interface Basket {
  /** Dishes on the list, with the number of people and what is wanted for each. */
  dishes: { recipe: string; people: number; want: string[] }[];
  /** Things typed in by hand. */
  extras: string[];
  /** Ticked off, by ingredient id or by the typed words with a "+" in front. */
  got: string[];
}
export const EMPTY_BASKET: Basket = { dishes: [], extras: [], got: [] };

export interface Line {
  id: string;
  /** "3 onions", "400 g rice". */
  text: string;
  aisle: Aisle;
  /** The dishes it is for. */
  dishes: string[];
}
/** `n` of `from` in the unit of `to`: one dish weighs its flour, another takes it by the spoon. Null when there is no telling. */
function inUnitOf(n: number, from: Ingredient, to: Ingredient): number | null {
  if (from.unit === to.unit) return n;
  const cup = from.cup ?? to.cup;
  const ml = (i: Ingredient) => (i.unit === "ml" ? 1 : i.unit === "tsp" ? TSP : i.unit === "tbsp" ? TBSP : i.unit === "g" && cup ? CUP / cup : null);
  const a = ml(from);
  const b = ml(to);
  return a && b ? (n * a) / b : null;
}
/** A line goes by the ingredient's id, and by its unit too where two of them cannot be added up. */
const isFor = (line: string, want: readonly string[]) => want.includes(line.split("|")[0]!);
/** One line for each thing. Amounts are added up first and only then rounded, upwards. What is counted is added as each dish asks for it. */
export function shoppingLines(b: Basket, recipes: readonly Recipe[], units: Units): Line[] {
  const sums = new Map<string, { i: Ingredient; n: number; dishes: string[] }>();
  for (const d of b.dishes) {
    const r = recipes.find((x) => x.id === d.recipe);
    if (!r) continue;
    for (const i of r.ingredients) {
      if (!d.want.includes(i.id)) continue;
      const exact = amountFor(i, r.serves, d.people);
      const n = COUNTED(i) ? countOf(exact, i.half) : exact;
      const old = sums.get(i.id);
      const more = old ? inUnitOf(n, i, old.i) : null;
      if (old && more !== null) {
        // A shop sells by weight, so the line is in grams as soon as one dish is.
        const grams = i.unit === "g" && old.i.unit !== "g" ? inUnitOf(old.n, old.i, i) : null;
        sums.set(i.id, { i: grams === null ? old.i : i, n: grams === null ? old.n + more : grams + n, dishes: [...old.dishes, r.name] });
      } else {
        const id = old ? `${i.id}|${i.unit}` : i.id;
        const same = sums.get(id);
        sums.set(id, { i, n: n + (same?.n ?? 0), dishes: [...(same?.dishes ?? []), r.name] });
      }
    }
  }
  return [...sums].map(([id, { i, n, dishes }]) => ({ id, text: buyText(i, n, units), aisle: i.aisle, dishes }));
}
export function putDish(b: Basket, recipe: string, people: number, want: string[]): Basket {
  // A thing that is wanted again is no longer ticked off: the amount has changed.
  return { ...b, dishes: [...b.dishes.filter((d) => d.recipe !== recipe), { recipe, people, want }], got: b.got.filter((g) => !isFor(g, want)) };
}
export const dropDish = (b: Basket, recipe: string): Basket => {
  const dishes = b.dishes.filter((d) => d.recipe !== recipe);
  return { ...b, dishes, got: b.got.filter((g) => g.startsWith("+") || dishes.some((d) => isFor(g, d.want))) };
};
